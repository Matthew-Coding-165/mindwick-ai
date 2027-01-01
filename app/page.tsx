import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ShieldCheck,
} from "lucide-react";
import Logo from "@/components/Logo";
import BrandLogo from "@/components/BrandLogo";
import LandingCtas from "@/components/LandingCtas";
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

const REPO_URL = "https://github.com/Matthew-Coding-165/mindwick-ai";

const FAQ = [
  {
    q: "What is MindWick AI?",
    a: "MindWick AI connects your Gmail, Calendar, Docs and Classroom (read-only), spots tests from clues across all of them, turns what's due into one small next step, adds step-by-step AI study help, and includes an AI humanizer for your own writing.",
  },
  {
    q: "Do I need to connect anything first?",
    a: "Yes. MindWick only shows your workspace after you connect your school tools (read-only Gmail, Calendar, Docs and Classroom) and a free NVIDIA AI key. The app walks you through every click — about 7 minutes, once. Want a peek first? Choose “Preview the sample workspace (not connected)” on the sign-in page.",
  },
  {
    q: "Is it really free?",
    a: "Yes. The free plan costs nothing and needs no card: planner, focus timer, library, connectors, Suggestions, 5 AI helps and 3 humanizer rewrites a day. MindWick Plus ($4.99/mo or $34.99/yr) starts with a 1-day free trial — a credit or debit card is required at checkout and is charged after the day unless you cancel first. We remind you 8 hours before the charge, and you can cancel before the trial ends at no cost.",
  },
  {
    q: "What does the AI humanizer do?",
    a: "Paste your own draft and MindWick rewrites it in a natural, casual or concise voice — keeping your facts and meaning while cutting stiff, AI-sounding phrases. It's limited to 3 rewrites a day on Free and 30 on Plus, and it's meant for your own writing, not for faking someone else's work.",
  },
  {
    q: "Does MindWick do my homework for me?",
    a: "No. Ask MindWick shows the steps, a common trap and a quick check, plus quiz and flashcard follow-ups. It won't impersonate you or sit a live exam.",
  },
  {
    q: "Does it work on my phone and computer?",
    a: "Yes. MindWick installs from your browser as an app (PWA) on iPhone, iPad, Android, Chromebook, Mac and Windows — no app store needed — or you can just open it in your browser.",
  },
  {
    q: "What happens to my data?",
    a: "It stays yours. Connectors are read-only, student data is never sold, and you can disconnect Google or delete your account at any time.",
  },
];

function buildJsonLd(base: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: "MindWick",
        alternateName: ["MindWick AI", "MindWick study app"],
        description: "MindWick AI — Never wonder what's next. The study app with test suggestions, step-by-step AI help and an AI humanizer.",
        publisher: { "@id": `${base}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: "MindWick",
        url: `${base}/`,
        logo: `${base}/icons/icon-512.png`,
        sameAs: [REPO_URL],
      },
      {
        "@type": "SoftwareApplication",
        name: "MindWick",
        alternateName: ["MindWick AI", "MindWick study app"],
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, iOS, Android",
        url: `${base}/`,
        description:
          "MindWick AI connects Gmail, Calendar, Docs and Classroom, spots upcoming tests, turns work into one tiny next step, gives step-by-step AI study help, and includes a limited AI humanizer that makes your own writing sound natural.",
        sameAs: [REPO_URL],
        offers: [
          { "@type": "Offer", name: "Free", price: "0", priceCurrency: "USD" },
          { "@type": "Offer", name: "MindWick Plus monthly", price: "4.99", priceCurrency: "USD" },
          { "@type": "Offer", name: "MindWick Plus yearly", price: "34.99", priceCurrency: "USD" },
        ],
        featureList: [
          "Upcoming test suggestions across Gmail, Calendar, Docs and Classroom",
          "One tiny next step every day",
          "Week planner and focus timer",
          "AI study help: explain, step-by-step, quiz and flashcards",
          "AI humanizer that rewrites your own drafts naturally (3 free rewrites a day, 30 on Plus)",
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
    <div className="dk">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="dk-nav">
        <div className="dk-container dk-nav-inner">
          <Logo href="/" light />
          <nav className="dk-nav-links" aria-label="Primary">
            <Link href="#features">Features</Link>
            <Link href="#humanizer">Humanizer</Link>
            <Link href="#connectors">Connectors</Link>
            <Link href="#pricing">Pricing</Link>
            <Link href="#faq">FAQ</Link>
          </nav>
          <div className="dk-nav-actions">
            <Link href="/login" className="dk-nav-login">
              Log in
            </Link>
            <Link href="/login" className="dk-btn dk-btn--white dk-btn--sm">
              Open MindWick
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="dk-hero">
          <div className="dk-hero-bg" aria-hidden="true">
            <span className="dk-blob dk-blob--a" />
            <span className="dk-blob dk-blob--b" />
            <span className="dk-blob dk-blob--c" />
            <span className="dk-star dk-star--1">✦</span>
            <span className="dk-star dk-star--2">✦</span>
            <span className="dk-star dk-star--3">✧</span>
            <span className="dk-star dk-star--4">✦</span>
            <span className="dk-star dk-star--5">✧</span>
          </div>

          <div className="dk-container dk-hero-inner">
            <div className="dk-hero-copy">
              <p className="dk-kicker">
                <span aria-hidden="true" /> MindWick AI · Never wonder what&apos;s next.
              </p>
              <h1>
                School,
                <br />
                <em>already sorted.</em>
              </h1>
              <p className="dk-hero-sub">
                Your school tools, one tiny next step, tests spotted early, and an AI that helps you learn it, write it
                and sound like <strong>you</strong>.
              </p>
            </div>

            <div className="dk-hero-art" aria-hidden="true">
              <div className="dk-art-glow" />
              <div className="dk-mock dk-mock--now">
                <div className="dk-mock-top">
                  <span className="dk-pill dk-pill--lime">NOW</span>
                  <span className="dk-mock-meta">Math · Algebra II</span>
                  <span className="dk-mock-time">25 min</span>
                </div>
                <h2>Quadratic functions worksheet</h2>
                <div className="dk-mock-first">
                  <span>First step · just 2 minutes</span>
                  <strong>Open to page 142 and do the first problem.</strong>
                </div>
                <div className="dk-mock-actions">
                  <span className="dk-mock-btn dk-mock-btn--dark">Start focus</span>
                  <span className="dk-mock-btn dk-mock-btn--ghost">I&apos;m stuck</span>
                </div>
              </div>

              <div className="dk-float dk-float--test">
                <span className="dk-logo-tile">
                  <BrandLogo name="classroom" size={24} />
                </span>
                <div>
                  <span>Test spotted</span>
                  <strong>Science · animals</strong>
                </div>
              </div>

              <div className="dk-float dk-float--human">
                <span className="dk-float-tag">Humanizer</span>
                <p>
                  <s>delve into the tapestry</s>
                </p>
                <p className="dk-float-after">dig into the mix</p>
              </div>

              <div className="dk-float dk-float--logos">
                <span className="dk-logo-tile">
                  <BrandLogo name="gmail" size={24} />
                </span>
                <span className="dk-logo-tile">
                  <BrandLogo name="calendar" size={24} />
                </span>
                <span className="dk-logo-tile">
                  <BrandLogo name="docs" size={24} />
                </span>
                <span className="dk-logo-tile">
                  <BrandLogo name="classroom" size={24} />
                </span>
                <span>4 sources · read-only</span>
              </div>
            </div>
          </div>

          <div className="dk-container dk-hero-cta">
            <LandingCtas showDetected />
            <p className="dk-hero-note">
              Free forever plan · 5 AI helps + 3 humanizer rewrites a day · No card for Free · Connects read-only to Gmail, Calendar,
              Docs &amp; Classroom · iPhone, iPad, Android, Chromebook, Mac &amp; Windows
            </p>
          </div>
        </section>

        {/* TODAY */}
        <section className="dk-panel dk-panel--violet" id="features">
          <div className="dk-container dk-panel-grid">
            <div className="dk-panel-art" aria-hidden="true">
              <div className="dk-panel-mock dk-panel-mock--today">
                <div className="dk-mock-top">
                  <span className="dk-pill dk-pill--lime">TODAY</span>
                  <span className="dk-mock-meta">5 on deck · 1 due today</span>
                </div>
                <div className="dk-step-line">
                  <span className="dk-step-num">1</span>
                  <div>
                    <strong>Quadratic functions worksheet</strong>
                    <small>Open to page 142 · 2 min first step</small>
                  </div>
                  <span className="dk-check" />
                </div>
                <div className="dk-step-line">
                  <span className="dk-step-num">2</span>
                  <div>
                    <strong>Read Act 2, Scene 1</strong>
                    <small>Tomorrow 8:45 PM · 25 min</small>
                  </div>
                  <span className="dk-check" />
                </div>
                <div className="dk-step-line">
                  <span className="dk-step-num">3</span>
                  <div>
                    <strong>Cell division lab report</strong>
                    <small>Sat 8:30 AM · 45 min</small>
                  </div>
                  <span className="dk-check" />
                </div>
                <div className="dk-panel-float">
                  <span className="dk-pill dk-pill--dark">Start focus</span>
                  <span className="dk-float-note">2 minutes counts</span>
                </div>
              </div>
            </div>
            <div className="dk-panel-copy">
              <span className="dk-panel-chip">Today</span>
              <h2>
                One tiny step.
                <br />
                <em>Then the next.</em>
              </h2>
              <p>
                Open MindWick to one two-minute move — not a wall of red overdue items. Everything else waits its turn in Up
                next, and nothing makes you feel behind.
              </p>
              <ul className="dk-ticks">
                <li>
                  <Check size={16} aria-hidden="true" /> A Now card that tells you exactly where to start
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Tiny steps instead of giant assignments
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> A focus timer that counts starts, not broken streaks
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* SUGGESTIONS */}
        <section className="dk-panel dk-panel--teal" id="suggestions">
          <div className="dk-container dk-panel-grid dk-panel-grid--flip">
            <div className="dk-panel-copy">
              <span className="dk-panel-chip">Suggestions</span>
              <h2>
                Tests, before
                <br />
                <em>they sneak up.</em>
              </h2>
              <p>
                MindWick reads your emails, calendar, docs and Classroom together. When several clues point to the same
                test, it says so, shows the evidence, and builds a three-step prep plan.
              </p>
              <ul className="dk-ticks">
                <li>
                  <Check size={16} aria-hidden="true" /> &ldquo;MindWick assumes you have an upcoming Science test on animals&rdquo;
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> 6 clues across Gmail, Calendar, Docs &amp; Classroom
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Missed one? Tell MindWick the subject and date
                </li>
              </ul>
            </div>
            <div className="dk-panel-art" aria-hidden="true">
              <div className="dk-panel-mock dk-panel-mock--suggest">
                <div className="dk-logos-row">
                  <span className="dk-logo-tile">
                    <BrandLogo name="gmail" size={26} />
                  </span>
                  <span className="dk-logo-tile">
                    <BrandLogo name="calendar" size={26} />
                  </span>
                  <span className="dk-logo-tile">
                    <BrandLogo name="docs" size={26} />
                  </span>
                  <span className="dk-logo-tile">
                    <BrandLogo name="classroom" size={26} />
                  </span>
                  <span className="dk-arrow">→</span>
                  <span className="dk-pill dk-pill--lime">6 clues</span>
                </div>
                <h3>
                  MindWick assumes you have an upcoming <span>Science test on animals</span>
                </h3>
                <div className="dk-evidence">
                  <span>Calendar</span>
                  <p>Science — Animals Unit Test · Mon, Jan 4</p>
                </div>
                <div className="dk-evidence">
                  <span>Email</span>
                  <p>Science test on animals — study guide</p>
                </div>
                <div className="dk-evidence">
                  <span>Classroom</span>
                  <p>Animals unit test review · due Jan 1</p>
                </div>
                <div className="dk-panel-float">
                  <span className="dk-pill dk-pill--dark">+ Add 3 prep tasks</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HUMANIZER */}
        <section className="dk-panel dk-panel--rose" id="humanizer">
          <div className="dk-container dk-panel-grid">
            <div className="dk-panel-art" aria-hidden="true">
              <div className="dk-panel-mock dk-panel-mock--human">
                <div className="dk-human-row">
                  <span className="dk-human-label">Before</span>
                  <p className="dk-human-before">
                    &ldquo;In today&apos;s fast-paced world, it is important to note that plants <mark>utilize</mark> sunlight
                    to <mark>facilitate</mark> the <mark>seamless tapestry</mark> of nature. <mark>Furthermore</mark>, we
                    must <mark>delve into</mark> this <mark>multifaceted landscape</mark>.&rdquo;
                  </p>
                </div>
                <div className="dk-human-arrow">↓</div>
                <div className="dk-human-row dk-human-row--after">
                  <span className="dk-human-label dk-human-label--after">After · Natural</span>
                  <p className="dk-human-after">
                    &ldquo;Now, remember that plants use sunlight to help the smooth mix of nature. Also, we must dig
                    into this complex scene.&rdquo;
                  </p>
                </div>
                <div className="dk-panel-float">
                  <span className="dk-pill dk-pill--dark">3 free rewrites a day</span>
                  <span className="dk-float-note">30 on Plus</span>
                </div>
              </div>
            </div>
            <div className="dk-panel-copy">
              <span className="dk-panel-chip dk-panel-chip--new">New · Humanizer</span>
              <h2>
                Sound like you.
                <br />
                <em>Not a robot.</em>
              </h2>
              <p>
                Paste your own draft and get it back natural — same facts, fewer stiff phrases. Pick Natural, Casual or
                Concise. Limited on purpose: 3 free rewrites a day, 30 on Plus.
              </p>
              <ul className="dk-ticks">
                <li>
                  <Check size={16} aria-hidden="true" /> Keeps your meaning, facts and point of view
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Swaps &ldquo;delve into the tapestry&rdquo; for words you&apos;d actually say
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> For your own writing — never to fake someone else&apos;s work
                </li>
              </ul>
              <Link href="/login?next=%2Fapp%2Fhumanizer" className="dk-inline-link">
                Try the humanizer <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* CONNECTORS + ASK */}
        <section className="dk-panel dk-panel--blue" id="connectors">
          <div className="dk-container dk-panel-grid dk-panel-grid--flip">
            <div className="dk-panel-copy">
              <span className="dk-panel-chip">Connectors + Ask MindWick</span>
              <h2>
                All your school.
                <br />
                <em>One calm place.</em>
              </h2>
              <p>
                Read-only Gmail, Calendar, Docs and Classroom turn what&apos;s due into one-tap tasks. Stuck? Ask MindWick gives
                you the steps, the trap to avoid and a quick check — not just an answer.
              </p>
              <ul className="dk-ticks">
                <li>
                  <Check size={16} aria-hidden="true" /> Read-only connectors — revoke anytime, never sold
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Explain · Step-by-step · Quiz · Flashcards
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> Photo or text questions once AI is connected
                </li>
              </ul>
            </div>
            <div className="dk-panel-art" aria-hidden="true">
              <div className="dk-panel-mock dk-panel-mock--ask">
                <div className="dk-ask-top">
                  <span className="dk-pill dk-pill--dark">Step-by-step</span>
                  <span className="dk-mock-meta">Math · 2x + 5 = 17</span>
                </div>
                <h3>Let&apos;s solve 2x + 5 = 17</h3>
                <ol className="dk-ask-steps">
                  <li>
                    <strong>Undo the addition.</strong> Subtract 5 from both sides: 2x = 12
                  </li>
                  <li>
                    <strong>Undo the multiplication.</strong> Divide by 2: x = 6
                  </li>
                  <li>
                    <strong>Check it.</strong> 2(6) + 5 = 17 ✓
                  </li>
                </ol>
                <div className="dk-ask-answer">
                  Final answer: <strong>x = 6</strong>
                </div>
                <div className="dk-panel-float">
                  <span className="dk-pill dk-pill--lime">Quiz me</span>
                  <span className="dk-float-tag-dark">Explain simpler</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section className="dk-pricing" id="pricing">
          <div className="dk-container">
            <div className="dk-section-head">
              <span className="dk-panel-chip">Pricing</span>
              <h2>
                Free to get sorted.
                <br />
                <em>Plus when you want more.</em>
              </h2>
              <p>Start free. Upgrade for unlimited AI help and 30 humanizer rewrites a day.</p>
            </div>
            <div className="dk-price-grid">
              <article className="dk-price-card">
                <span className="dk-price-name">Free</span>
                <div className="dk-price-amount">
                  <strong>$0</strong>
                  <span>forever</span>
                </div>
                <p className="dk-price-sub">Everything you need to get sorted and try it all.</p>
                <ul>
                  <li>
                    <Check size={16} aria-hidden="true" /> One next step, planner and focus timer
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Read-only Gmail, Calendar, Docs &amp; Classroom
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> 5 AI helps + 3 humanizer rewrites a day
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Saved library on phone, tablet &amp; computer
                  </li>
                </ul>
                <Link href="/login?next=%2Fapp" className="dk-btn dk-btn--outline dk-btn--full">
                  Start free <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </article>

              <article className="dk-price-card dk-price-card--plus">
                <span className="dk-price-ribbon">Most popular</span>
                <span className="dk-price-name">MindWick Plus</span>
                <div className="dk-price-amount">
                  <strong>$34.99</strong>
                  <span>/year · or $4.99/mo</span>
                </div>
                <p className="dk-price-sub">Unlimited study help and more room to write. 1 day free — card required at checkout, 8-hour warning before the charge.</p>
                <ul>
                  <li>
                    <Check size={16} aria-hidden="true" /> <strong>Unlimited AI helps</strong> — no daily cap
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> Photo questions with live vision AI
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> 30 AI humanizer rewrites a day
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> All four study modes + follow-ups
                  </li>
                  <li>
                    <Check size={16} aria-hidden="true" /> One Plus plan on every device
                  </li>
                </ul>
                <Link href="/login?next=%2Fapp%2Fsettings%3Ftab%3Dplan" className="dk-btn dk-btn--browser dk-btn--full">
                  Start 1-day free trial <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <p className="dk-price-fine">Card required at checkout. Cancel before the trial ends and you won&apos;t be charged. Save 42% with yearly billing.</p>
              </article>
            </div>
            <p className="dk-price-foot">
              <ShieldCheck size={15} aria-hidden="true" /> No ads for minors. No selling student data. Cancel in two taps.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="dk-faq" id="faq">
          <div className="dk-container dk-faq-grid">
            <div>
              <span className="dk-panel-chip">FAQ</span>
              <h2>
                Good to know
                <br />
                <em>before you start.</em>
              </h2>
              <p className="dk-faq-intro">
                Still curious? Tap &ldquo;Open in your browser&rdquo; above to connect your school tools and a free NVIDIA
                key — or preview the clearly labelled sample workspace, with nothing connected. The sign-in page shows
                both.
              </p>
              <Link href="/login" className="dk-btn dk-btn--outline">
                Open MindWick <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <div className="dk-faq-list">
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
        <section className="dk-final">
          <div className="dk-container dk-final-inner">
            <span className="dk-panel-chip">MindWick AI</span>
            <h2>
              Never wonder
              <br />
              <em>what&apos;s next.</em>
            </h2>
            <p>Your school tools, one tiny next step, and an AI that helps you learn — and write — like you.</p>
            <LandingCtas size="md" className="dk-cta-row--center" />
          </div>
        </section>
      </main>

      <footer className="dk-footer">
        <div className="dk-container dk-footer-grid">
          <div className="dk-footer-brand">
            <Logo href="/" light />
            <p>Never wonder what&apos;s next. Built for students — and the grown-ups who love them.</p>
            <div className="dk-footer-logos" aria-hidden="true">
              <BrandLogo name="gmail" size={22} />
              <BrandLogo name="calendar" size={22} />
              <BrandLogo name="docs" size={22} />
              <BrandLogo name="classroom" size={22} />
            </div>
          </div>
          <div className="dk-footer-cols">
            <div>
              <strong>Product</strong>
              <Link href="#features">Today</Link>
              <Link href="#suggestions">Suggestions</Link>
              <Link href="#humanizer">Humanizer</Link>
              <Link href="#connectors">Connectors</Link>
              <Link href="#pricing">Pricing</Link>
            </div>
            <div>
              <strong>Get started</strong>
              <Link href="/login">Log in</Link>
              <Link href="/login">Sample preview (not connected)</Link>
              <Link href="/login?next=%2Fapp%2Fsettings%3Ftab%3Dplan">MindWick Plus</Link>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </div>
            <div>
              <strong>Legal</strong>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <a href="mailto:support@mindwick.ai">support@mindwick.ai</a>
            </div>
          </div>
        </div>
        <div className="dk-container dk-footer-bottom">
          <span>© 2026 MindWick AI. Never wonder what&apos;s next.</span>
          <span>Read-only connectors · No ads for minors · Made for students</span>
        </div>
      </footer>
    </div>
  );
}
