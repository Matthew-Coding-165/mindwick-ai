# How to set up payments in MindWick AI (Stripe)

MindWick uses **Stripe Checkout** for MindWick Plus. No card numbers ever touch the MindWick server: the student is redirected to Stripe's secure Checkout page, and Stripe sends the result back to the app through a webhook. This guide walks you through it from zero to live payments.

## What the app already does

- **Plans:** Free ($0) and **MindWick Plus — $4.99/month or $34.99/year**.
- **1-day free trial with card required:**
  - Stripe Checkout is created with `subscription_data[trial_period_days]=1`, `payment_method_collection=always`, `payment_method_types[0]=card` and `missing_payment_method=cancel`.
  - That means **a credit/debit card is required to start the trial**, the card is saved by Stripe, and Stripe charges it automatically when the 1-day trial ends.
  - If no valid payment method is available at the end of the trial, Stripe cancels the subscription instead of creating an unpaid invoice.
- **8-hour warning:** once the trial has ≤ 8 hours left, the app shows a warning banner + Settings → Plan notice with the charge amount/time and a **Manage or cancel** link. If `RESEND_API_KEY` + `EMAIL_FROM` are set, it also emails one reminder; an hourly cron (`POST /api/billing/trial-reminders`) covers students who do not open the app.
- **Manage/cancel:** enabled through the Stripe Customer Portal.
- **Demo mode (no Stripe keys):** the upgrade dialog shows a clearly labelled **test-card step** so you can click through the card-required flow locally. It never sends real card data anywhere — the browser validates a test card like `4242 4242 4242 4242` locally and only sends the last 4 digits. **Never enter a real card in demo mode.** Add Stripe keys to process real payments.

## Route map (for reference)

| Path | What it does |
| --- | --- |
| `app/api/billing/checkout/route.ts` | Creates a Stripe Checkout Session (subscription mode, 1-day trial, card required, $4.99/mo or $34.99/yr) and returns its URL. In demo mode it requires `demoCard.last4` (test card) before starting a simulated trial. |
| `app/api/billing/complete/route.ts` | Stripe returns the student here after Checkout; looks up the session/subscription, activates Plus, sets trial end + renewal date. |
| `app/api/billing/webhook/route.ts` | Verifies Stripe's signature and keeps plan state in sync (`checkout.session.completed`, `customer.subscription.created/updated/deleted`). |
| `app/api/billing/portal/route.ts` | Opens the Stripe Customer Portal for **Manage billing**. |
| `app/api/billing/downgrade/route.ts` | Demo-only switch back to Free when no real billing exists. |
| `app/api/billing/trial-reminders/route.ts` | Optional cron endpoint (`Authorization: Bearer $CRON_SECRET`) that emails 8-hour warnings to due trial users. |
| `lib/billing.ts` | Trial constants (1 day, 8h reminder), prices, amount labels, `trialWarningFor()`. |
| `components/UpgradeModal.tsx` | Pricing modal, demo test-card form (when Stripe is not configured), redirect to Stripe Checkout (when configured). |
| `components/TrialWarningBanner.tsx` | In-app 8-hour warning banner on every workspace page. |

---

## Part 1 — Create your Stripe account (10 minutes)

1. Go to **https://dashboard.stripe.com/register** and create a Stripe account for the app owner (your friend or you).
2. Complete the **business/profile** details Stripe asks for (name, address, bank account, tax ID if needed). You can build and test in **Test mode** before the business is fully activated.
3. In the Stripe Dashboard, turn on **Test mode** (top-right toggle) while you set everything up. Test mode uses fake cards and no real money moves.

## Part 2 — Add the secret key to MindWick

1. In Stripe Dashboard (Test mode): **Developers → API keys**.
2. Copy the **Secret key** — it starts with `sk_test_...` in Test mode (and `sk_live_...` in Live mode). Do **not** use the publishable key here; MindWick only needs the secret key server-side.
3. Add it to the app's host (Render/Railway/Fly/VPS) as an environment variable:

   ```bash
   STRIPE_SECRET_KEY=sk_test_...
   ```

   On **Render**: your service → **Environment** → **Add Environment Variable** → key `STRIPE_SECRET_KEY`, value `sk_test_...` → **Save Changes** (this restarts the service).

4. Also set the app's public URL (needed for Stripe redirects and emails):

   ```bash
   APP_URL=https://your-domain.com
   ```

   On a temporary tunnel this must be the current tunnel URL.
5. Security: never put `STRIPE_SECRET_KEY` in frontend code, `NEXT_PUBLIC_*`, Git, or chat. The app reads it only in server routes (`app/api/billing/*`). Never commit `.env` files.

## Part 3 — Set up the webhook (keeps plans in sync)

Stripe must tell MindWick when a subscription starts, changes, or is cancelled.

1. In Stripe Dashboard (Test mode): **Developers → Webhooks → Add endpoint**.
2. **Endpoint URL:** `https://your-domain.com/api/billing/webhook`
3. **Events to send** — select these four:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Click **Add endpoint**.
5. On the webhook page, click **Reveal** under **Signing secret** and copy `whsec_...`.
6. Add it to your host environment variables:

   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

7. Redeploy/restart. MindWick verifies every webhook's Stripe signature (`Stripe-Signature`) before accepting it.

> Going live later? You must create a **separate webhook endpoint in Live mode** and use the live `whsec_...` signing secret. Test-mode webhooks do not receive live events.

## Part 4 — Enable the Customer Portal (cancel / update card)

1. In Stripe Dashboard: **Settings → Billing → Customer portal** (or search “Customer portal”).
2. Activate the portal for **your account**.
3. Allow customers to: **Cancel subscriptions**, **Update payment methods**, **View invoice history**.
4. Save. The **Manage billing** button in MindWick Settings opens this portal.

## Part 5 — 8-hour trial warning email + cron (recommended)

The in-app warning works with no extra setup. To also email students 8 hours before the first charge:

1. Create a free **Resend** account at https://resend.com, verify your sending domain, and create an API key.
2. Add environment variables:

   ```bash
   RESEND_API_KEY=re_...
   EMAIL_FROM=MindWick <hello@your-domain.com>
   CRON_SECRET=make-a-long-random-secret
   ```

3. Schedule an hourly job that calls:

   ```bash
   curl -X POST \
     -H "Authorization: Bearer $CRON_SECRET" \
     https://your-domain.com/api/billing/trial-reminders
   ```

   - On **Render**: create a **Cron Job** (hourly) with the curl command, or use any external cron service.
   - On **Railway/Fly/VPS**: add a cron entry or a scheduled job.
4. The reminder is sent **once** per trial (`trialReminderSentAt`). The same reminder can also fire on the next `/api/me` request inside the 8-hour window if cron is not set — but a cron is more reliable for students who closed the app.
5. If your reminder link uses the app URL, make sure `APP_URL` points at your live domain.

## Part 6 — Test the whole flow (Test mode)

Use Stripe's **test cards** in Checkout (never use a real card in Test mode):

| Test card | What it simulates |
| --- | --- |
| `4242 4242 4242 4242` | Successful payment (any future expiry, any CVC) |
| `4000 0025 0000 3155` | 3D Secure authentication required |
| `4000 0000 0000 0002` | Card declined |
| `4000 0000 0000 9995` | Insufficient funds |

Checklist:

1. Open the app → sign in → **Settings → Plan** → **Start 1-day free trial**.
2. Confirm the button goes to **Stripe Checkout** (URL `checkout.stripe.com`), **not** straight into the app.
3. Confirm Stripe **requires a card** for the free trial. On the Checkout page you should see the 1-day trial and a card field; you should not be able to start the trial without entering a card.
4. Pay with `4242 4242 4242 4242` → you return to Settings → `checkout=success` → MindWick Plus activates. Check **both**:
   - `data/store.json` (or your database) shows `plan: "plus"`, `planTrialEndsAt` about 1 day ahead and `planRenewsAt` after that.
   - Stripe Dashboard → **Customers** shows the customer with a **trialing** subscription.
5. **Test the 8-hour warning:** the trial end is stored in `planTrialEndsAt`. In Stripe Test mode you can create a **Test clock** (`Developers → Test clocks` / via Stripe CLI) and advance it so the trial is inside the final 8 hours; reload the workspace and confirm the red/orange banner appears with the amount, end time, and **Manage or cancel**.
   - Local shortcut (demo mode only): edit `data/store.json` and set `planTrialEndsAt` to 7 hours from now, then reload Settings → Plan. The banner and Settings notice appear.
6. Open **Manage billing** → Stripe portal opens → cancel the test subscription → return to the app; it should downgrade to Free (via webhook/portal refresh).
7. Test the **decline card** (`4000 0000 0000 0002`): Checkout should stay open and show a Stripe error; no Plus activation.
8. Check the webhook delivery: Stripe Dashboard → **Developers → Webhooks → your endpoint → Attempts**; events should show `200`.
9. If email is configured, confirm the 8-hour reminder arrives once and `trialReminderSentAt` is saved.

> If you change the webhook URL/domain later, update it in Stripe too, otherwise subscription updates will not reach MindWick.

## Part 7 — Go live checklist

- [ ] Stripe business account fully activated (bank account + business details).
- [ ] Create/activate the **live** Customer Portal.
- [ ] Switch to **Live mode** in Stripe; copy `sk_live_...` into `STRIPE_SECRET_KEY`.
- [ ] Create a **Live mode webhook** — same URL and 4 events — and set `STRIPE_WEBHOOK_SECRET` to the live `whsec_...`.
- [ ] Set `APP_URL` to the final HTTPS domain; update `GOOGLE_*`/`MICROSOFT_*`/`SCHOOLOGY_*` redirect URIs if the domain changed.
- [ ] Set `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`; run the hourly cron.
- [ ] Run one small real purchase (or Stripe live test flow) and refund it to verify payouts/statement descriptor.
- [ ] Set the Stripe **statement descriptor** (e.g. `MINDWICK AI`) so charges are recognizable.
- [ ] Review taxes (Stripe Tax optional), refund policy, terms/privacy, and email/SMS consent with counsel.
- [ ] Confirm prices: $4.99/month or $34.99/year after a 1-day free trial; renewal terms, cancellation and trial-end reminder are disclosed at checkout.
- [ ] Add alerts/monitoring for failed webhooks and failed payments.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| “Couldn't start checkout. Check your Stripe configuration.” | `STRIPE_SECRET_KEY` missing/wrong, or using a publishable key instead of the secret key. Check server logs for the Stripe status/body. |
| Checkout allows trial with no card | Confirm the deployed code has `payment_method_collection=always` and `payment_method_types[0]=card`; redeploy after changing code. |
| Paid but account stays Free | Webhook not reaching `/api/billing/webhook` or wrong `STRIPE_WEBHOOK_SECRET`. Check Stripe webhook Attempts and test the endpoint with Stripe CLI (`stripe listen --forward-to localhost:3000/api/billing/webhook`). |
| Webhook returns 400 signature error | `STRIPE_WEBHOOK_SECRET` doesn't match the endpoint/mode, or body was modified by a proxy. Copy the signing secret again; use raw body. |
| `/api/billing/complete` redirects to error | `APP_URL`/domain wrong, `STRIPE_SECRET_KEY` wrong mode (test key with live session), or session not complete. |
| Manage billing button doesn't open portal | Customer Portal not activated in Stripe, or user has no Stripe customer ID (demo subscription). |
| Trial reminder email not sent | `RESEND_API_KEY` / `EMAIL_FROM` missing, user already got the once-only reminder, cron not running, or user outside the 8-hour window. Check server logs for `trial reminder`. |
| Demo mode says CARD_REQUIRED | In demo mode the UI must collect the test card first. That is intentional — real deployments require a card on Stripe Checkout. Never enter a real card into demo mode. |
| Local webhook testing | Install Stripe CLI, run `stripe login`, `stripe listen --forward-to localhost:3000/api/billing/webhook`, use the printed `whsec_...` as `STRIPE_WEBHOOK_SECRET`, and trigger test events. |

## Pricing summary used in code

| Interval | Price | Stripe inline price | Trial |
| --- | --- | --- | --- |
| Monthly | $4.99/month | `unit_amount=499`, `recurring[interval]=month` | 1 day, card required |
| Yearly | $34.99/year | `unit_amount=3499`, `recurring[interval]=year` | 1 day, card required |

No Stripe Price IDs need to be created in the dashboard — the app creates Checkout Sessions with inline prices (`lib/billing.ts` → `PLUS_PRICES`).
