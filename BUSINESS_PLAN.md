# MindWick AI — Go-to-market & parent outreach plan

*Working draft — January 2026. Numbers marked “target” are hypotheses to test, not promises.*

## 1. The short version

**MindWick AI** turns school chaos into one calm next step. Students connect school tools read-only (Gmail, Calendar, Docs, Classroom) and a free NVIDIA key, get one tiny step to do next, early test alerts, unlimited step-by-step homework help, and a humanizer that learns how they write (from their own samples) for their own writing.

- **Motto:** *Never wonder what’s next.*
- **Free plan:** planner, focus timer, library, connectors, Suggestions, unlimited Homework help, 5 Ask helps + 3 humanizer rewrites a day.
- **MindWick Plus:** $4.99/month or $34.99/year with a **1-day free trial**. Card is charged when the trial ends, with an **8-hour warning** (in-app banner + email when email is configured) and a one-tap way to cancel before the charge.
- **Primary initial buyer:** parents of students in grades 8–12 (13+ first, so COPPA is simpler). Younger students only through a parent/guardian.
- **Why parents care:** less nightly nagging, clearer next steps, tests spotted before they sneak up, read-only Google access, no ads for minors, and no selling student data.
- **First goal:** 100 activated families (connected Google + AI and completed at least one study help or humanizer rewrite) and 10 paid subscribers through warm parent networks before spending on ads.

> **Name note — do this before spending on marketing:** “MindWick” is already used by an unrelated trading-education site (mindwick.de), and `mindwick.ai`/`.com` availability and trademarks must be verified. Do a USPTO/EUIPO/IP Australia/NZ search and buy the domain + social handles before printing flyers or running ads. Keep a backup name shortlisted in case the trademark check is blocked.

## 2. Customer & problem

### Who we serve first

| Segment | What they feel | What triggers them to try |
| --- | --- | --- |
| **Parents of Grade 8–12 students** | “I don’t know what’s actually due — everything is spread across five apps.” | A missed test, a late-night meltdown, a new semester |
| **Busy students (14–18)** | “I don’t know where to start, so I open TikTok instead.” | A big assignment or exam week |
| **Tutors & learning centres** | Students arrive unprepared and disorganised. | A simple tool to recommend between sessions |
| **PTA / parent groups** | Wants practical, safe tools without another data-hungry app. | A parent-night demo or a trusted member’s recommendation |

Start with parents of 13+ students. Marketing to under-13s without a parent-managed flow adds COPPA risk; do that later with counsel.

### Jobs to be done

1. **“Tell me what to do next.”** One tiny step beats a wall of overdue items.
2. **“Warn me before the test sneaks up.”** Read clues across Gmail, Calendar, Docs and Classroom and show the evidence.
3. **“Help me understand, not just copy.”** Step-by-step explanations, quizzes, flashcards, common traps.
4. **“Make my own writing sound like me.”** A limited humanizer for the student’s own draft — never to fake someone else’s work or dodge detectors.
5. **“I can trust this with my kid.”** Read-only access, revoke anytime, no ads for minors, no data selling, no shame streaks.

## 3. Positioning & messages

### One-liner

> **MindWick AI — Never wonder what’s next.** Connect your school tools, get one tiny next step, spot tests early, and learn the material with AI that teaches.

### Parent version

> MindWick connects your child’s school tools **read-only**, turns what’s due into one small next step, and warns them before tests sneak up. It helps them learn the material instead of just handing over answers — and helps their own writing sound like them. No ads for minors. No selling student data. Cancel anytime.

### Proof points (use these, nothing unverifiable)

- **Read-only** Google access: Gmail, Calendar, Docs, Classroom. It cannot send email, edit files or change a calendar.
- **One tiny next step**, a week planner and a focus timer that counts starts, not broken streaks.
- **Test clues across 4 apps** with the evidence shown, not a black box.
- **Study modes that teach:** explain, step-by-step, quiz, flashcards.
- **Humanizer is limited and honest:** 3 free rewrites/day, 30 on Plus, for your own writing.
- **Trial is transparent:** 1 day free, then $4.99/mo or $34.99/yr; reminder **8 hours before the charge**; cancel before the trial ends and you are not charged.
- **Works on iPhone, iPad, Android, Samsung, Chromebook, Mac, Windows and Linux** from the browser; installs as an app without an app store.
- **Connects the apps schools already use:** Google Workspace (Gmail, Calendar, Docs, Classroom), Microsoft 365 & Education (Outlook Mail, Calendar, OneDrive/Office, Teams, To Do), Schoology, Canvas LMS, Moodle — with expandable Apps & APIs sections showing exactly which read-only APIs connect and what keys are needed.

### Do NOT say

- “Boosts grades by X%” unless we have a study proving it.
- “Undetectable” / “beats AI detectors” / “writes your essay for you” / “does your homework for you while you look like you're typing.” This damages trust with teachers and contradicts the product. The Homework tab gives unlimited step-by-step teaching help; the Humanizer only rewrites the student's own draft in their own voice. We will not build fake typing or Google Doc impersonation.
- “Official Google partner” or “school approved” unless we actually have that approval.
- “No data collected.” We use data to run the service; say “read-only school access; never sold; no ads for minors.”

## 4. Pricing & unit economics

| Plan | Price | What’s included |
| --- | --- | --- |
| Free | $0 | Planner, Today, Focus, Library, read-only connectors, Suggestions, **5 AI helps + 3 humanizer rewrites/day** |
| Plus | **$4.99/mo** or **$34.99/yr** | Unlimited AI helps, photo questions, all study modes/follow-ups, **30 humanizer rewrites/day**, every device |

**Trial policy:** 1-day free trial, card captured at checkout (Stripe), automatic charge when trial ends, **8-hour warning** shown in the app and emailed when `RESEND_API_KEY` / `EMAIL_FROM` are configured. If a card is missing at trial end, the subscription cancels rather than creating an unpaid invoice.

**Illustrative economics — test, don’t assume:**

- Stripe fees roughly 2.9% + $0.30 per charge (USD card). On $4.99 monthly, fees are about 9%; yearly billing is much more efficient.
- Yearly plan ($34.99) is the anchor; show the monthly equivalent (~$2.92/mo) and “Save 42%.”
- Target CAC: **$10–$25 per paying family** through referrals/content and local partnerships. Stop paid ad tests above that unless retention proves otherwise.
- Because the trial is only 1 day, expect many users to hit the 8-hour warning before they have tried much. Optimise onboarding for **activation within the first 30 minutes**: connect tools → complete one study help or humanizer rewrite → save a task.
- Watch AI cost per active user. NVIDIA’s free developer tier is a trial (about 40 requests/min, prompts may be collected to improve NVIDIA’s models; production needs NVIDIA AI Enterprise, a partner/paid endpoint or self-hosting). Budget and rate-limit before scaling ads.

**Before charging real families:** configure Stripe live keys, customer portal, webhook (`checkout.session.completed`, `customer.subscription.*`), and the trial-reminder email (Resend) plus optional cron (`POST /api/billing/trial-reminders` with `Authorization: Bearer $CRON_SECRET`). Without email, the in-app warning still appears, but do not rely on it alone for real charges.

## 5. Channels & how to reach parents

### Phase A — Warm network & local trust (first 100 families)

1. **Your own network first.** Send a personal note to 30–50 parents you know, ask for 10 minutes of honest feedback, not a sale. Offer free beta access for the first 50 families.
2. **PTA / PTO / parent associations.** Offer a **free 20-minute parent-night demo** titled *“How to help your teen stop drowning in five apps.”* No sales pitch; teach one routine. Ask the PTA to share a one-page guide and a demo link.
3. **Parent Facebook groups & WhatsApp class groups.** Ask the admin first; post as a parent/helper, not spam. Share a practical tip (e.g. “How to find test dates hiding in Gmail and Classroom”) and mention MindWick in one short sentence.
4. **Local and online tutoring centres / academic coaches.** Give tutors a promo code or partner link (e.g. 20% off first month). Tutors see disorganised students every week. Do not claim school endorsement.
5. **Libraries & community centres.** Ask to run a free “study hack night” for teens and parents; bring QR cards to the login page.
6. **School counsellors & teachers (informational only).** Share a one-pager for their parent newsletter. Be clear the tool is parent/student-purchased, not a school-district service, and do not ask for student lists.

### Phase B — Content engine (weeks 3–12)

Publish short, genuinely useful parent guides on the website and repurpose them:

- “How to find test dates hiding in Gmail, Calendar, Docs and Classroom.”
- “The 2-minute first step: why your teen stalls before starting.”
- “How to talk to your teen about AI writing help without encouraging cheating.”
- “Why read-only access matters when you give an app your school account.”
- “A 15-minute Sunday reset for the week ahead.”

Formats:
- **Short video (30–45s):** phone screen recording of Today → Now card → “I’m stuck” → quiz; caption: “One tiny step, then the next.”
- **Parent carousel / Facebook post:** 5 screenshots + plain text, no hype.
- **Email newsletter (monthly):** one study tip, one parent question, one product update.

### Phase C — Referral loop

- Every Plus partner gets a **share link** to a free parent guide (not a spammy invite). When a referred family becomes paid, the referrer gets **$10 credit** or one free month.
- Beta families: ask for a one-line quote and permission to use their first name + city only. Never use a student’s face, school or full name without written parent consent.
- After a family’s first successful study help, show a gentle share prompt: “Know a parent who’s always asking what’s due? Share this guide.”

### Phase D — Paid tests (only after 100 activated families)

Start small: **$10/day** for 14 days on Meta/Facebook targeted to parents of high-school teens + Google Search on low-cost intent keywords (“study planner app for teens”, “AI tutor that teaches”, not competitor brand names). Measure cost per activated family and per paid subscriber. Kill ads with CAC > $25 unless yearly retention proves stronger.

## 6. Launch assets — copy you can use

### A. Personal text / DM to a parent

> Hey [Name] — I’m working on MindWick, a study app that turns school chaos into one tiny next step. It connects Gmail/Calendar/Docs/Classroom read-only, spots tests early, and helps with studying without just giving answers. Could I get 10 minutes of your honest feedback? If you want, I’ll share a free demo link — no pressure at all.

### B. PTA / parent group message (ask admin first)

> Hi parents — I’m sharing a free 1-page guide on finding test dates hiding across Gmail, Calendar, Docs and Classroom. I’m also building a small app called MindWick AI that turns what’s due into one tiny next step and gives step-by-step study help (read-only Google access, no ads for minors, no selling data). If you’re curious, it’s free to try; Plus is $4.99/mo or $34.99/yr after a 1-day trial with a reminder 8 hours before the charge. Happy to answer questions — mods please remove if this isn’t allowed.

### C. Parent-night invite

> **Free parent night: “Never wonder what’s next.”**
> A 20-minute walkthrough of one calm routine for the week ahead. Learn how to spot test dates across school apps, how to give read-only access safely, and how to use AI for learning rather than cheating. Bring your phone or laptop. [Date/time/location or Zoom] — free, no sales pitch.

### D. Flyer copy (one page)

- **Headline:** School, already sorted.
- **Sub:** Connect your school tools, get one tiny next step, spot tests early, study with AI that teaches.
- **QR:** link to the live app sign-in page.
- **Trust footer:** Read-only access · No ads for minors · Never sell student data · Cancel anytime + 8-hour trial reminder.
- **Trial line:** Free plan forever. Plus $4.99/mo or $34.99/yr after a 1-day free trial — cancel before the trial ends and you won’t be charged.

### E. Social captions

- “The hardest part of homework isn’t the homework — it’s starting. MindWick gives one tiny next step. Free to try. Read-only school connectors. No ads for minors.”
- “Tests hide in four apps: Gmail, Calendar, Docs and Classroom. MindWick reads them read-only and flags the clues before the test sneaks up.”
- “AI can explain the steps, quiz you, and make your own writing clearer. It shouldn’t sit the exam for you. That’s the line we don’t cross.”

## 7. 90-day plan

| Timeline | Priorities | Done when |
| --- | --- | --- |
| **Days 1–14: foundations** | Verify trademark/domain for MindWick; buy domain + email; configure Google OAuth (project + test users, scopes, redirect URI) and NVIDIA key; deploy on permanent HTTPS hosting with `APP_URL`; set up Stripe test mode + Resend + `CRON_SECRET`; draft privacy/terms and parent consent policy with counsel; add basic privacy-friendly analytics | A parent can sign in on a phone in under 2 minutes after the dashboard is configured |
| **Days 15–28: 25 beta families** | Recruit 25 families from warm network; observe 5 onboarding calls; fix top 3 friction points; write 3 parent guides and a 45-second demo video | 20 activated families; 5 testimonials (with written consent) |
| **Days 29–45: local launch** | PTA demo night; 2 tutoring-centre partnerships; Facebook group posts (with permission); referral offer live; weekly email #1 | 100 activated families; first 5 paid subscribers |
| **Days 46–60: content & proof** | Publish weekly guide + short video; collect anonymised usage outcomes (“completed first study help”, not grade claims); add testimonial sections to landing page | 10 paid subscribers; D30 retention baseline |
| **Days 61–75: paid test** | $10–$15/day Meta + search test for 14 days; A/B landing headline (parent promise vs student promise); build parent referral assets | CAC measured per channel; CAC < $25 or channel killed |
| **Days 76–90: decide & scale** | Double down on the 1–2 best channels; apply for Google OAuth verification if public users exceed test users; move to paid NVIDIA capacity before traffic grows; set up weekly metrics review | 200 activated families; 25 paid subscribers; repeatable CAC and retention |

## 8. Budget (first 90 days)

| Item | Lean ($/month) | Test ($/month) | Notes |
| --- | --- | --- | --- |
| Hosting + disk | $7–$12 | $25–$50 | Render/Railway/Fly with persistent disk; move DB later |
| Domain + email | ~$3 (billed yearly) | ~$3 | Check name before buying |
| Email sending (Resend) | $0–$20 | $20–$50 | Needed for 8-hour trial warning email |
| Design / video / flyer | $0–$50 | $150–$300 | Canva/phone recordings first |
| Paid social + search | $0 | $300–$500 | Only after activation & retention look healthy |
| Legal review (one-off) | $300–$800 | $800–$1,500 | Privacy, terms, parent consent; not legal advice here |
| AI / infrastructure buffer | $25 | $100 | NVIDIA production/paid endpoint, rate limits |
| **Total** | **~$30–$150/mo + one-off legal** | **~$600–$1,000/mo** | Pause ads if CAC > $25 |

## 9. Metrics to watch weekly

- **Activation:** % of sign-ins that connect both Google and NVIDIA and complete one study help or humanizer rewrite within 24 hours.
- **Time to first wow:** minutes from sign-in to first completed help/rewrite (target < 10).
- **Trial starts → 8-hour warning shown → trial-to-paid conversion** (with 1-day trial, measure hourly, not weekly).
- **Trial reminder delivery:** in-app warning seen vs email sent/delivered/opened.
- **Retention:** D7/D30 return after activation; weekly active families; humanizer repeat use.
- **Referral:** share link clicks, referred sign-ups, referred paid families.
- **Trust:** support emails about data/Google access; uninstall/churn reasons.
- **Channel CAC and LTV** (monthly vs yearly mix; churn; AI cost per active user).

## 10. Privacy, ethics & compliance guardrails

- **Under 13 (COPPA):** do not market directly to under-13s. If we later allow younger students, add a parent-managed consent flow and get counsel review first.
- **Schools / FERPA:** we are not a school official or a district service. Don’t ask schools for student rosters or imply endorsement. If we sell to schools later, use a written data-processing agreement and student privacy policy.
- **Google API:** request only the read-only scopes we need; use data only to provide the user-facing features; never sell it or use it for ads; publish the privacy policy and Google API disclosure; honour revocation immediately.
- **NVIDIA:** free tier is a trial; prompts/outputs may be used to improve NVIDIA products. Tell users not to submit private information; move to a paid/enterprise or self-hosted model before commercial scale.
- **Email/SMS:** only email parents/users who opted in; include unsubscribe in marketing email; the trial reminder is transactional. Keep consent records.
- **Testimonials:** written parent consent; use first name + city only; never student names, faces, schools or grades.
- **Humanizer:** market it as “make your own writing clearer and sound like you” — never as a detector workaround. Keep limits (3 free / 30 Plus per day).
- **Billing:** clearly disclose 1-day trial, price, automatic charge date and how to cancel before checkout; send the 8-hour warning; honour refunds quickly in early beta to protect trust.
- **Data store:** current MVP uses a single JSON file. Before public scale, move to Postgres, add backups, encryption at rest, rate limiting and audit logs; document retention/deletion.

## 11. Risks & mitigations

| Risk | Mitigation |
| --- | --- |
| **MindWick name conflict / trademark** | Check USPTO/EUIPO/IP Australia/NZ and `mindwick.ai`/`.com` before spending on brand assets; secure domains/handles; keep backup name. Do not print large flyer runs until cleared. |
| **Parents can’t connect easily** | One-time owner setup on a computer (Google guide has 6 tiny steps with Copy/Paste; NVIDIA guide has 3 steps); after that phones just tap Continue with Google and paste the key with one tap. Gate has a “Stuck connecting?” panel and “Check again.” |
| **Google OAuth limits** | While in Testing only Test-user emails can sign in (up to 100, reconnect weekly). For public launch publish/submit verification for restricted scopes (Gmail/Drive read) — budget weeks and a security assessment. |
| **Trial charge disputes** | 1-day trial is short; the 8-hour in-app + email warning and easy cancel are essential. Test the reminder cron and Stripe portal end-to-end before launch. |
| **AI cost / NVIDIA trial terms** | Rate-limit, monitor usage, move to paid/enterprise before scaling; disclose trial logging in onboarding. |
| **Trust with teachers** | Consistent “teaches, doesn’t cheat” messaging; humanizer limits; never market as detector evasion. |
| **Single JSON store** | Migrate to Postgres before > a few hundred active users; back up daily now. |

## 12. Week-one owner checklist

- [ ] Decide final name after trademark/domain check (MindWick AI or backup).
- [ ] Buy domain + set up support email; update `support@` and `APP_URL`.
- [ ] Google Cloud project + OAuth client + test users + 5 read-only scopes; paste credentials in the app or env.
- [ ] NVIDIA key (owner) and note trial limits; plan paid capacity before growth.
- [ ] Stripe live products/prices ($4.99/mo, $34.99/yr), webhook, customer portal; confirm 1-day trial and 8-hour reminder work with a real test card.
- [ ] Resend key + `EMAIL_FROM` + `CRON_SECRET`, plus a daily cron calling `/api/billing/trial-reminders`; test the 8-hour warning in-app and by email.
- [ ] Run `/privacy` and `/terms` past counsel; add parent consent path if marketing to under-13s.
- [ ] Record a 45-second demo on a phone and write 3 parent guides.
- [ ] Recruit 25 beta families; book one PTA/parent-night date.
