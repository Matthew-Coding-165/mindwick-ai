import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  Camera,
  CalendarDays,
  Check,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  ListOrdered,
  Lock,
  Mail,
  Play,
  Plug,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Logo from "@/components/Logo";
import BrandLogo from "@/components/BrandLogo";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_OG_DESCRIPTION,
  SITE_TITLE,
  SITE_TITLE_FULL,
  requestSiteUrl,
} from "@/lib/seo";

/** Rendered per request so canonical/OG/JSON-LD URLs always match the live domain. */
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const base = await requestSiteUrl();
  return {
    title: { absolute: SITE_TITLE_FULL },
    description: SITE_DESCRIPTION,
    keywords: SITE_KEYWORDS,
    alternates: { canonical: `${base}/` },
    openGraph: {
      type: "website",
      url: `${base}/`,
      siteName: SITE_NAME,
      locale: "en_US",
      title: SITE_TITLE,
      description: SITE_OG_DESCRIPTION,
      images: [{ ...OG_IMAGE, url: `${base}/og.png` }],
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_TITLE,
      description: SITE_OG_DESCRIPTION,
      images: [`${base}/og.png`],
    },
  };
}


const FAQ = [
  {
    q: "What does Cue do?",
    a: "Cue connects Gmail, Calendar, Docs and Classroom (read-only), spots tests from clues across all of them, and turns what's due into one small next step. Ask Cue adds step-by-step study help that teaches instead of just answering.",
  },
  {
    q: "Is it really free?",
    a: "Yes. The planner, focus timer, library and connectors are free, with 5 AI helps a day. Cue Plus ($4.99/mo or $34.99/yr, 7 days free) removes the cap and adds live photo questions.",
  },
  {
    q: "Does Cue do my homework for me?",
    a: "No. Ask Cue shows the steps, a common trap and a quick check, plus quiz and flashcard follow-ups. It won't impersonate you or sit a live exam.",
  },
  {
    q: "Does it work on my phone and computer?",
    a: "Yes. Cue is an installable web app (PWA) for iPhone, Android, Chromebook, Mac and Windows. Add it to your home screen and it opens like an app.",
  },
  {
    q: "What happens to my data?",
    a: "It stays yours. Connectors are read-only, student data is never sold, and you can disconnect Google or delete your account at any time.",
  },
];

function buildJsonLd(siteUrlBase: string) {
  return {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrlBase}/#website`,
      url: `${siteUrlBase}/`,
      name: "Cue",
      alternateName: ["Cue AI", "Cue study app"],
      description: "Cue AI — Never wonder what's next. The AI study planner and homework helper that connects your school tools.",
      publisher: { "@id": `${siteUrlBase}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${siteUrlBase}/#organization`,
      name: "Cue",
      url: `${siteUrlBase}/`,
      logo: `${siteUrlBase}/icons/icon-512.png`,
    },
    {
      "@type": "SoftwareApplication",
      name: "Cue",
      alternateName: ["Cue AI", "Cue study app"],
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, iOS, Android",
      url: `${siteUrlBase}/`,
      description:
        "Cue AI connects Gmail, Calendar, Docs and Classroom, spots upcoming tests, turns work into one tiny next step, and gives step-by-step AI study help that teaches.",
      offers: [
        { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
        { "@type": "Offer", name: "Cue Plus monthly", price: "4.99", priceCurrency: "USD" },
        { "@type": "Offer", name: "Cue Plus yearly", price: "34.99", priceCurrency: "USD" },
      ],
      featureList: [
        "Upcoming test suggestions across Gmail, Calendar, Docs and Classroom",
        "One tiny next step every day",
        "Week planner and focus timer",
        "AI study help: explain, step-by-step, quiz and flashcards",
        "Installable web app for phone, tablet and computer",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
  };
}

export default async function LandingPage() {
  const baseUrl = await requestSiteUrl();
  const jsonLd = buildJsonLd(baseUrl);

  return (
    <div className="landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Logo href="/" />
          <nav className="lp-nav-links" aria-label="Primary">
            <Link href="#features">Features</Link>
            <Link href="#connectors">Connectors</Link>
            <Link href="#ask">Ask Cue</Link>
            <Link href="#pricing">Pricing</Link>
          </nav>
          <div className="lp-nav-actions">
            <Link href="/login" className="lp-nav-login">
              Log in
            </Link>
            <Link href="/login" className="btn btn--ink btn--sm">
              Start free <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="lp-hero">
          <div className="lp-container lp-hero-grid">
            <div className="lp-hero-copy">
              <p className="lp-kicker">
                <span className="lp-kicker-dot" aria-hidden="true" />
                Never wonder what&apos;s next.
              </p>
              <h1 className="lp-hero-title">
                School,
                <br />
                <em>already sorted.</em>
              </h1>
              <p className="lp-hero-sub">
                Cue connects your school tools, flags tests before they sneak up, and turns what&apos;s due into{" "}
                <strong>one tiny next step</strong> — then helps you learn it for real.
              </p>
              <div className="lp-hero-actions">
                <Link href="/login" className="btn btn--coral btn--lg">
                  Start free <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <a href="/api/auth/demo?next=/app" className="btn btn--ghost btn--lg">
                  <span className="lp-play-dot">
                    <Play size={13} fill="currentColor" aria-hidden="true" />
                  </span>
                  Try the live demo
                </a>
              </div>
              <p className="lp-hero-note">
                <CheckCircle2 size={15} aria-hidden="true" /> Free forever
                <span>·</span>
                <CheckCircle2 size={15} aria-hidden="true" /> 7-day Plus trial
                <span>·</span>
                <CheckCircle2 size={15} aria-hidden="true" /> No card for free
              </p>
            </div>

            <div className="lp-hero-art" aria-label="Preview of Cue showing a connected assignment and one next step">
              <svg className="hero-thread" viewBox="0 0 620 600" fill="none" aria-hidden="true">
                <path d="M120 88 C 200 150, 235 170, 292 218" stroke="var(--coral)" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
                <path d="M500 120 C 440 160, 410 180, 355 220" stroke="var(--coral)" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
                <path d="M86 410 C 180 390, 240 350, 300 330" stroke="var(--coral)" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
                <path d="M520 470 C 440 430, 380 400, 335 360" stroke="var(--coral)" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
                <circle cx="292" cy="218" r="4" fill="var(--coral)" />
                <circle cx="355" cy="220" r="4" fill="var(--coral)" />
                <circle cx="300" cy="330" r="4" fill="var(--coral)" />
                <circle cx="335" cy="360" r="4" fill="var(--coral)" />
              </svg>

              <div className="hero-chip hero-chip--gmail">
                <BrandLogo name="gmail" size={30} />
                <div>
                  <span>Gmail · Ms. Alvarez</span>
                  <strong>Lab report due Thu</strong>
                </div>
                <span className="hero-chip-plus" aria-hidden="true">+</span>
              </div>

              <div className="hero-chip hero-chip--calendar">
                <BrandLogo name="calendar" size={30} />
                <div>
                  <span>Calendar</span>
                  <strong>Algebra II quiz · 9:00</strong>
                </div>
              </div>

              <div className="hero-now-card">
                <div className="hero-now-top">
                  <span className="lime-tag">Now</span>
                  <span>Math · Algebra II</span>
                  <span className="hero-now-time">12 min</span>
                </div>
                <h2>Quadratic functions worksheet</h2>
                <div className="hero-now-first">
                  <span>
                    <Sparkles size={13} aria-hidden="true" /> First step · just 2 minutes
                  </span>
                  <p>Open to page 142 and do just the first problem.</p>
                </div>
                <div className="hero-now-steps" aria-hidden="true">
                  <span className="is-current">1</span>
                  <i />
                  <span>2</span>
                  <i />
                  <span>3</span>
                  <i />
                  <span>4</span>
                  <em>Then hand it in</em>
                </div>
                <div className="hero-now-btn">
                  <Play size={14} fill="currentColor" aria-hidden="true" /> Start focus
                </div>
              </div>

              <div className="hero-chip hero-chip--docs">
                <BrandLogo name="drive" size={30} />
                <div>
                  <span>Docs · just edited</span>
                  <strong>Unit 4: Quadratic notes</strong>
                </div>
                <span className="hero-chip-state">Study</span>
              </div>

              <div className="hero-chip hero-chip--ask">
                <span className="hero-chip-icon tone-amber">
                  <Sparkles size={15} aria-hidden="true" />
                </span>
                <div>
                  <span>Ask Cue · Step-by-step</span>
                  <strong>2x + 5 = 17 → x = 6</strong>
                </div>
              </div>

              <span className="hero-asterisk" aria-hidden="true">
                ✳
              </span>
            </div>
          </div>

          <div className="lp-container">
            <div className="lp-works-with">
              <span>Works with your school&apos;s tools</span>
              <div className="lp-works-with-list">
                <span><BrandLogo name="gmail" size={20} /> Gmail</span>
                <span><BrandLogo name="calendar" size={20} /> Google Calendar</span>
                <span><BrandLogo name="docs" size={20} /> Google Docs</span>
                <span><BrandLogo name="classroom" size={20} /> Google Classroom</span>
                <span className="is-next"><Plug size={15} aria-hidden="true" /> Outlook &amp; more soon</span>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="lp-section" id="features">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="eyebrow">Why Cue</p>
              <h2>
                More than a planner.
                <br />
                <em>Less than a panic.</em>
              </h2>
              <p>Most school apps hand you another list. Cue starts with what&apos;s already in your school tools and carries it to handed in.</p>
            </div>

            <div className="lp-feature-grid">
              <article className="lp-feature lp-feature--coral">
                <span className="lp-feature-num">01</span>
                <span className="lp-feature-icon">
                  <Camera size={22} aria-hidden="true" />
                </span>
                <h3>Capture once, from anywhere.</h3>
                <p>Snap it, paste it, or let Cue pull it from Gmail, Classroom or Drive — then it breaks the work into tiny steps.</p>
                <div className="lp-feature-visual lp-capture-visual" aria-hidden="true">
                  <span className="lp-mini-chip"><Mail size={13} /> lab report due Thu</span>
                  <span className="lp-mini-arrow"><ArrowRight size={13} /></span>
                  <span className="lp-mini-chip lp-mini-chip--dark"><Sparkles size={13} /> 5 tiny steps</span>
                </div>
              </article>

              <article className="lp-feature lp-feature--lime">
                <span className="lp-feature-num">02</span>
                <span className="lp-feature-icon">
                  <ListOrdered size={22} aria-hidden="true" />
                </span>
                <h3>One next step. Always.</h3>
                <p>Open Cue to one two-minute move — never a wall of overdue red. The rest waits its turn, and missed work gets re-planned without the shame.</p>
                <div className="lp-feature-visual lp-step-visual" aria-hidden="true">
                  <span className="lp-step-pill is-current"><Check size={12} /> 1. Open to p.142</span>
                  <span className="lp-step-pill">2. First two problems</span>
                  <span className="lp-step-pill">3. Star anything stuck</span>
                </div>
              </article>

              <article className="lp-feature lp-feature--sky">
                <span className="lp-feature-num">03</span>
                <span className="lp-feature-icon">
                  <Lightbulb size={22} aria-hidden="true" />
                </span>
                <h3>Cue connects the dots.</h3>
                <p>Emails, calendar, docs and slides read together. When clues point to a test — like a science test on animals — Cue says so and builds the prep plan.</p>
                <div className="lp-feature-visual lp-dots-visual" aria-hidden="true">
                  <BrandLogo name="gmail" size={24} />
                  <BrandLogo name="calendar" size={24} />
                  <BrandLogo name="docs" size={24} />
                  <BrandLogo name="classroom" size={24} />
                  <span className="lp-dots-arrow"><ArrowRight size={14} /></span>
                  <span className="lp-mini-chip lp-mini-chip--dark"><Lightbulb size={13} /> Science test on animals</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* CONNECTORS */}
        <section className="lp-dark" id="connectors">
          <div className="lp-container lp-dark-grid">
            <div className="lp-dark-copy">
              <p className="eyebrow eyebrow--lime">Built-in connectors</p>
              <h2>
                Connect once.
                <br />
                <em>Cue handles the rest.</em>
              </h2>
              <p>Read-only connectors bring the schoolwork already in your inbox, calendar and Drive into one calm plan.</p>
              <ul className="lp-dark-list">
                <li>
                  <span><Mail size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Gmail → tasks</strong>
                    <p>Teacher emails with deadlines become one-tap tasks.</p>
                  </div>
                </li>
                <li>
                  <span><CalendarDays size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Calendar → context</strong>
                    <p>Quizzes, practices and meetings sit beside your plan.</p>
                  </div>
                </li>
                <li>
                  <span><FileText size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Docs &amp; Drive → study sessions</strong>
                    <p>Notes and review sheets become quizzes and flashcards.</p>
                  </div>
                </li>
                <li>
                  <span><GraduationCap size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Classroom → everything due</strong>
                    <p>Assignments from every class, in one place.</p>
                  </div>
                </li>
              </ul>
              <div className="lp-trust-row">
                <span><ShieldCheck size={15} aria-hidden="true" /> Read-only access</span>
                <span><Lock size={15} aria-hidden="true" /> Revoke anytime</span>
                <span><CheckCircle2 size={15} aria-hidden="true" /> Never sells your data</span>
              </div>
            </div>

            <div className="lp-pipe" aria-label="Connected sources flowing into Cue's plan">
              <div className="lp-pipe-head">
                <span className="status-dot status-dot--live" aria-hidden="true" /> 4 sources synced
                <span>just now</span>
              </div>
              <div className="lp-pipe-row">
                <BrandLogo name="gmail" size={34} />
                <div>
                  <em>Gmail · Ms. Alvarez</em>
                  <strong>Cell division lab report — due soon</strong>
                </div>
                <span className="pipe-action">+ Add task</span>
              </div>
              <div className="lp-pipe-row">
                <BrandLogo name="calendar" size={34} />
                <div>
                  <em>Calendar · Tuesday 9:00 AM</em>
                  <strong>Algebra II quiz · Room 214</strong>
                </div>
                <span className="pipe-tag">Quiz</span>
              </div>
              <div className="lp-pipe-row">
                <BrandLogo name="drive" size={34} />
                <div>
                  <em>Docs · edited 3 hr ago</em>
                  <strong>Quadratic Functions — Unit 4 Notes</strong>
                </div>
                <span className="pipe-action">Study</span>
              </div>
              <div className="lp-pipe-row">
                <BrandLogo name="classroom" size={34} />
                <div>
                  <em>Classroom · 4 classes</em>
                  <strong>Science test on animals — clues found</strong>
                </div>
                <span className="pipe-tag">Spotted</span>
              </div>
              <div className="lp-pipe-flow" aria-hidden="true">
                <span />
                <span />
                <span />
                <ArrowRight size={18} />
              </div>
              <div className="lp-pipe-result">
                <span className="lime-tag">Now</span>
                <div>
                  <strong>Open to p.142 and do the first problem.</strong>
                  <span>2 minutes · then the rest of the steps wait for you</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ASK CUE */}
        <section className="lp-section" id="ask">
          <div className="lp-container lp-ask-grid">
            <div className="lp-ask-copy">
              <p className="eyebrow">Ask Cue</p>
              <h2>
                Answers fast.
                <br />
                <em>Teaches faster.</em>
              </h2>
              <p>Snap a photo or paste a question. Choose how you want to learn it — a plain explanation, a walk-through, a quick quiz or flashcards.</p>
              <div className="lp-mode-grid">
                <div>
                  <span className="lp-mode-icon lp-mode-icon--coral"><ListOrdered size={18} aria-hidden="true" /></span>
                  <strong>Step-by-step</strong>
                  <p>Reasoning, not just the last line.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--lime"><Brain size={18} aria-hidden="true" /></span>
                  <strong>Quiz me</strong>
                  <p>Five questions, easy to stretch.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--sky"><Layers size={18} aria-hidden="true" /></span>
                  <strong>Flashcards</strong>
                  <p>Eight cards to cover and self-test.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--amber"><Sparkles size={18} aria-hidden="true" /></span>
                  <strong>Explain</strong>
                  <p>The idea in plain words.</p>
                </div>
              </div>
              <p className="lp-ask-integrity">
                <ShieldCheck size={17} aria-hidden="true" /> Plans, never pretends — Cue won&apos;t impersonate you, sit a live exam or dump answers without reasoning.
              </p>
              <Link href="/login?next=%2Fapp%2Fask" className="btn btn--ink">
                Try a question <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>

            <div className="lp-ask-demo" aria-label="Example Ask Cue answer">
              <div className="lp-ask-demo-top">
                <div className="lp-ask-modes">
                  <span>Explain</span>
                  <span className="is-active"><ListOrdered size={13} aria-hidden="true" /> Step-by-step</span>
                  <span>Quiz me</span>
                  <span>Flashcards</span>
                </div>
                <span className="tag tag--demo">Live answer preview</span>
              </div>
              <div className="lp-ask-q">
                <span className="lp-ask-q-label">Math · your question</span>
                <p>Solve 2x + 5 = 17</p>
              </div>
              <div className="lp-ask-a">
                <h3>Let&apos;s solve 2x + 5 = 17</h3>
                <p className="lp-ask-goal"><strong>Goal:</strong> get <strong>x</strong> by itself.</p>
                <ol>
                  <li>
                    <strong>Undo the addition first.</strong> Subtract 5 from both sides:
                    <span className="lp-math">2x = 17 − 5 → 2x = 12</span>
                  </li>
                  <li>
                    <strong>Undo the multiplication.</strong> Divide both sides by 2:
                    <span className="lp-math">x = 12 ÷ 2 → x = 6</span>
                  </li>
                  <li>
                    <strong>Check it.</strong> 2(6) + 5 = 17. Both sides match.
                  </li>
                </ol>
                <div className="lp-answer-box">Final answer: <strong>x = 6</strong></div>
                <div className="lp-trap">
                  <strong>Common trap</strong>
                  <p>Subtract 5 from both sides — and keep signs when you divide by a negative.</p>
                </div>
                <div className="lp-quickcheck">
                  <strong>Quick check</strong>
                  <p>What would you do first to solve 3x − 4 = 11?</p>
                </div>
              </div>
              <div className="lp-ask-demo-foot">
                <span><CheckCircle2 size={14} aria-hidden="true" /> Saved to Library</span>
                <div>
                  <span className="lp-demo-chip">Quiz me</span>
                  <span className="lp-demo-chip">Explain simpler</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section className="lp-section lp-section--tint" id="pricing">
          <div className="lp-container">
            <div className="lp-section-head lp-section-head--center">
              <p className="eyebrow">Pricing</p>
              <h2>
                Free to get sorted.
                <br />
                <em>Plus when you want more.</em>
              </h2>
              <p>Start free. Upgrade for unlimited AI help.</p>
            </div>

            <div className="lp-pricing-grid">
              <article className="lp-price-card">
                <div className="lp-price-head">
                  <span className="lp-price-name">Free</span>
                  <div className="lp-price-amount">
                    <strong>$0</strong>
                    <span>forever</span>
                  </div>
                  <p>Planner, focus, library and connectors.</p>
                </div>
                <ul className="lp-price-features">
                  <li><Check size={16} aria-hidden="true" /> One next step, tiny steps and planner</li>
                  <li><Check size={16} aria-hidden="true" /> Focus timer and saved study library</li>
                  <li><Check size={16} aria-hidden="true" /> 5 AI helps per day</li>
                  <li><Check size={16} aria-hidden="true" /> Read-only Gmail, Calendar, Docs &amp; Classroom</li>
                </ul>
                <Link href="/login?next=%2Fapp" className="btn btn--ghost btn--full">
                  Start free <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>

              <article className="lp-price-card lp-price-card--plus">
                <span className="lp-price-ribbon">Most popular</span>
                <div className="lp-price-head">
                  <span className="lp-price-name">Cue Plus</span>
                  <div className="lp-price-amount">
                    <strong>$34.99</strong>
                    <span>/year · or $4.99/mo</span>
                  </div>
                  <p>Unlimited study help. 7 days free.</p>
                </div>
                <ul className="lp-price-features">
                  <li><Check size={16} aria-hidden="true" /> <strong>Unlimited AI helps</strong> — no daily cap</li>
                  <li><Check size={16} aria-hidden="true" /> Photo questions with live vision AI</li>
                  <li><Check size={16} aria-hidden="true" /> All four study modes + follow-ups</li>
                  <li><Check size={16} aria-hidden="true" /> One Plus plan on every device</li>
                </ul>
                <Link href="/login?next=%2Fapp%2Fsettings%3Ftab%3Dplan" className="btn btn--coral btn--full">
                  Start 7-day free trial <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <p className="lp-price-fine">Cancel anytime. Save 42% with yearly billing.</p>
              </article>
            </div>

            <p className="lp-pricing-foot">
              <ShieldCheck size={15} aria-hidden="true" /> No ads for minors. No selling student data. Cancel in two taps.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="lp-section" id="faq">
          <div className="lp-container lp-faq-grid">
            <div>
              <p className="eyebrow">FAQ</p>
              <h2>
                Good to know
                <br />
                <em>before you start.</em>
              </h2>
              <p className="lp-faq-intro">Still curious? Try the demo — one tap, sample data, nothing connected until you choose.</p>
              <a href="/api/auth/demo?next=/app" className="btn btn--ink">
                Try the demo <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <div className="lp-faq-list">
              {FAQ.map((item, index) => (
                <details key={item.q} open={index === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="lp-cta">
          <div className="lp-container lp-cta-inner">
            <div>
              <p className="eyebrow eyebrow--lime">Never wonder what&apos;s next.</p>
              <h2>
                The assignment is already in your inbox.
                <br />
                <em>Let&apos;s make it smaller.</em>
              </h2>
            </div>
            <div className="lp-cta-actions">
              <Link href="/login" className="btn btn--lime btn--lg">
                Start free <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="/api/auth/demo?next=/app" className="btn btn--on-dark btn--lg">
                Try the demo
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <Logo href="/" light />
            <p>Never wonder what&apos;s next. Built for students — and the grown-ups who love them.</p>
          </div>
          <div className="lp-footer-cols">
            <div>
              <strong>Product</strong>
              <Link href="#features">Why Cue</Link>
              <Link href="#connectors">Connectors</Link>
              <Link href="#ask">Ask Cue</Link>
              <Link href="#pricing">Pricing</Link>
            </div>
            <div>
              <strong>Get started</strong>
              <Link href="/login">Log in</Link>
              <a href="/api/auth/demo?next=/app">Demo workspace</a>
              <Link href="/login?next=%2Fapp%2Fsettings%3Ftab%3Dplan">Cue Plus</Link>
            </div>
            <div>
              <strong>Legal</strong>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <a href="mailto:support@cue.study">support@cue.study</a>
            </div>
          </div>
        </div>
        <div className="lp-container lp-footer-bottom">
          <span>© 2026 Cue. Never wonder what&apos;s next.</span>
          <span className="lp-footer-legal">
            <span>Read-only connectors · No ads for minors</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
