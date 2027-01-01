import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  ListOrdered,
  Lock,
  Mail,
  Monitor,
  Play,
  Plug,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
} from "lucide-react";
import Logo from "@/components/Logo";

export default function LandingPage() {
  return (
    <div className="landing">
      <div className="lp-announce">
        <span className="lp-announce-dot" aria-hidden="true" />
        New: built-in Gmail, Calendar, Docs &amp; Classroom connectors
        <Link href="#connectors" className="lp-announce-link">
          See how it works <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>

      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <Logo href="/" />
          <nav className="lp-nav-links" aria-label="Primary">
            <Link href="#product">Product</Link>
            <Link href="#connectors">Connectors</Link>
            <Link href="#ask">Study help</Link>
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
                Built for grades 6–12 · iPhone, Android &amp; desktop
              </p>
              <h1 className="lp-hero-title">
                School,
                <br />
                <em>already sorted.</em>
              </h1>
              <p className="lp-hero-sub">
                Cue connects your Gmail, Calendar, Docs and Classroom, turns what&apos;s due into{" "}
                <strong>one small next step</strong>, and helps you learn it for real — not just copy an answer.
              </p>
              <div className="lp-hero-actions">
                <Link href="/login" className="btn btn--coral btn--lg">
                  Start studying free <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <a href="/api/auth/demo?next=/app" className="btn btn--ghost btn--lg">
                  <span className="lp-play-dot">
                    <Play size={13} fill="currentColor" aria-hidden="true" />
                  </span>
                  Try the live demo
                </a>
              </div>
              <p className="lp-hero-note">
                <CheckCircle2 size={15} aria-hidden="true" /> Free plan forever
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
                <span className="hero-chip-icon tone-coral">
                  <Mail size={15} aria-hidden="true" />
                </span>
                <div>
                  <span>Gmail · Ms. Alvarez</span>
                  <strong>Lab report due Thu</strong>
                </div>
                <span className="hero-chip-plus">+</span>
              </div>

              <div className="hero-chip hero-chip--calendar">
                <span className="hero-chip-icon tone-sky">
                  <CalendarDays size={15} aria-hidden="true" />
                </span>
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
                <span className="hero-chip-icon tone-leaf">
                  <FileText size={15} aria-hidden="true" />
                </span>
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
              <span>Works with the tools your school already uses</span>
              <div className="lp-works-with-list">
                <span><Mail size={16} aria-hidden="true" /> Gmail</span>
                <span><CalendarDays size={16} aria-hidden="true" /> Google Calendar</span>
                <span><FileText size={16} aria-hidden="true" /> Google Docs</span>
                <span><GraduationCap size={16} aria-hidden="true" /> Google Classroom</span>
                <span className="is-next"><Plug size={15} aria-hidden="true" /> Outlook &amp; more soon</span>
              </div>
            </div>
          </div>
        </section>

        {/* PRODUCT / 3 FEATURES */}
        <section className="lp-section" id="product">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="eyebrow">Why Cue</p>
              <h2>
                More than a planner.
                <br />
                <em>Less than a panic.</em>
              </h2>
              <p>
                Most school apps give you another list to maintain. Cue starts with what&apos;s already in your school
                tools and carries it all the way to <strong>handed in</strong>.
              </p>
            </div>

            <div className="lp-feature-grid">
              <article className="lp-feature lp-feature--coral">
                <span className="lp-feature-num">01</span>
                <span className="lp-feature-icon">
                  <Camera size={22} aria-hidden="true" />
                </span>
                <h3>Capture once, from anywhere.</h3>
                <p>
                  A photo of the whiteboard, a teacher email, a doc in Drive or a line you type. Cue pulls out the task,
                  the due date and the class — then breaks it into tiny steps.
                </p>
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
                <h3>Always know your one next step.</h3>
                <p>
                  Open Cue and see one two-minute move — not a wall of red overdue items. The Now card keeps the rest of
                  today&apos;s work waiting its turn, and missed tasks get rescheduled without the shame.
                </p>
                <div className="lp-feature-visual lp-step-visual" aria-hidden="true">
                  <span className="lp-step-pill is-current"><Check size={12} /> 1. Open to p.142</span>
                  <span className="lp-step-pill">2. First two problems</span>
                  <span className="lp-step-pill">3. Star anything stuck</span>
                </div>
              </article>

              <article className="lp-feature lp-feature--sky">
                <span className="lp-feature-num">03</span>
                <span className="lp-feature-icon">
                  <Sparkles size={22} aria-hidden="true" />
                </span>
                <h3>Help that actually teaches.</h3>
                <p>
                  Stuck on a concept? Ask Cue for the steps, a simpler explanation, a quiz or flashcards. It shows the
                  reasoning, points out the common trap, and checks you before moving on.
                </p>
                <div className="lp-feature-visual lp-modes-visual" aria-hidden="true">
                  <span><ListOrdered size={13} /> Step-by-step</span>
                  <span><Brain size={13} /> Quiz me</span>
                  <span><Layers size={13} /> Flashcards</span>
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
              <p>
                No copy-pasting between portals. Built-in, read-only connectors bring the schoolwork that&apos;s already
                in your inbox, calendar and Drive into one calm plan.
              </p>
              <ul className="lp-dark-list">
                <li>
                  <span><Mail size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Gmail → tasks</strong>
                    <p>Teacher emails with deadlines become one-tap tasks — nothing to retype.</p>
                  </div>
                </li>
                <li>
                  <span><CalendarDays size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Calendar → context</strong>
                    <p>Quizzes, practices and club meetings sit beside your study plan.</p>
                  </div>
                </li>
                <li>
                  <span><FileText size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Docs &amp; Drive → study sessions</strong>
                    <p>Turn notes, templates and review sheets into explanations, quizzes and flashcards.</p>
                  </div>
                </li>
                <li>
                  <span><GraduationCap size={18} aria-hidden="true" /></span>
                  <div>
                    <strong>Classroom → everything due</strong>
                    <p>Assignments from every class land in one place, sorted by what needs you first.</p>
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
                <span className="pipe-icon tone-coral"><Mail size={16} aria-hidden="true" /></span>
                <div>
                  <em>Gmail · Ms. Alvarez</em>
                  <strong>Cell division lab report — due soon</strong>
                </div>
                <span className="pipe-action">+ Add task</span>
              </div>
              <div className="lp-pipe-row">
                <span className="pipe-icon tone-sky"><CalendarDays size={16} aria-hidden="true" /></span>
                <div>
                  <em>Calendar · Tuesday 9:00 AM</em>
                  <strong>Algebra II quiz · Room 214</strong>
                </div>
                <span className="pipe-tag">Quiz</span>
              </div>
              <div className="lp-pipe-row">
                <span className="pipe-icon tone-leaf"><FileText size={16} aria-hidden="true" /></span>
                <div>
                  <em>Docs · edited 3 hr ago</em>
                  <strong>Quadratic Functions — Unit 4 Notes</strong>
                </div>
                <span className="pipe-action">Study</span>
              </div>
              <div className="lp-pipe-row">
                <span className="pipe-icon tone-amber"><GraduationCap size={16} aria-hidden="true" /></span>
                <div>
                  <em>Classroom · 4 classes</em>
                  <strong>6 assignments due this week</strong>
                </div>
                <span className="pipe-tag">Synced</span>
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
              <p>
                Snap a photo or paste a question. Choose how you want to learn it: a plain-language explanation, a
                step-by-step walk-through, a five-question quiz or eight quick flashcards.
              </p>
              <div className="lp-mode-grid">
                <div>
                  <span className="lp-mode-icon lp-mode-icon--coral"><ListOrdered size={18} aria-hidden="true" /></span>
                  <strong>Step-by-step</strong>
                  <p>See the reasoning, not just the final line.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--lime"><Brain size={18} aria-hidden="true" /></span>
                  <strong>Quiz me</strong>
                  <p>Five questions from easy to stretch, with a key.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--sky"><Layers size={18} aria-hidden="true" /></span>
                  <strong>Flashcards</strong>
                  <p>Eight quick cards you can cover and self-test.</p>
                </div>
                <div>
                  <span className="lp-mode-icon lp-mode-icon--amber"><Sparkles size={18} aria-hidden="true" /></span>
                  <strong>Explain</strong>
                  <p>The idea in plain words, with a quick check.</p>
                </div>
              </div>
              <div className="lp-ask-privacy">
                <ShieldCheck size={18} aria-hidden="true" />
                <p>
                  <strong>Plans, never pretends.</strong> Cue won&apos;t impersonate you, sit a live exam, or dump answers
                  without reasoning. Photo questions use a live AI key; the demo tutor shows sample responses until you add
                  one.
                </p>
              </div>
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

        {/* ONE APP EVERY SCREEN */}
        <section className="lp-section lp-section--tint">
          <div className="lp-container">
            <div className="lp-section-head lp-section-head--center">
              <p className="eyebrow">Any screen. Every kind of brain.</p>
              <h2>
                One calm app.
                <br />
                <em>Wherever you study.</em>
              </h2>
            </div>
            <div className="lp-values">
              <article>
                <span className="lp-value-icon"><Smartphone size={20} aria-hidden="true" /></span>
                <h3>iPhone, Android &amp; desktop</h3>
                <p>Install from the browser as an app (PWA), or use it on any computer. One account, always in sync.</p>
                <div className="lp-value-tags">
                  <span><Smartphone size={13} /> iOS</span>
                  <span><Monitor size={13} /> Desktop</span>
                  <span><Plug size={13} /> Android</span>
                </div>
              </article>
              <article>
                <span className="lp-value-icon"><Volume2 size={20} aria-hidden="true" /></span>
                <h3>Built for different brains</h3>
                <p>Read-aloud, plain language, big targets and calm mode. Three age modes: Together, Co-pilot and Solo.</p>
                <div className="lp-value-tags">
                  <span>Together · PreK–5</span>
                  <span>Co-pilot · 5–9</span>
                  <span>Solo · 9–12</span>
                </div>
              </article>
              <article>
                <span className="lp-value-icon"><Clock size={20} aria-hidden="true" /></span>
                <h3>Start in two minutes</h3>
                <p>A focus timer that counts starts, not broken streaks. Ambient noise optional. Stopping early is always allowed.</p>
                <div className="lp-value-tags">
                  <span>2-min start</span>
                  <span>No shame replans</span>
                  <span>Session log</span>
                </div>
              </article>
              <article>
                <span className="lp-value-icon"><BookOpen size={20} aria-hidden="true" /></span>
                <h3>Everything you learn, saved</h3>
                <p>Every explanation, quiz and flashcard stays in your Library, alongside the class docs you studied it from.</p>
                <div className="lp-value-tags">
                  <span>Saved helps</span>
                  <span>Connected docs</span>
                  <span>Searchable</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section className="lp-section" id="pricing">
          <div className="lp-container">
            <div className="lp-section-head lp-section-head--center">
              <p className="eyebrow">Pricing</p>
              <h2>
                Free to get sorted.
                <br />
                <em>Plus when you want more help.</em>
              </h2>
              <p>Start with the full planner and connectors, free. Upgrade for unlimited AI study help.</p>
            </div>

            <div className="lp-pricing-grid">
              <article className="lp-price-card">
                <div className="lp-price-head">
                  <span className="lp-price-name">Free</span>
                  <div className="lp-price-amount">
                    <strong>$0</strong>
                    <span>forever</span>
                  </div>
                  <p>Everything you need to get organized and try Cue.</p>
                </div>
                <ul className="lp-price-features">
                  <li><Check size={16} aria-hidden="true" /> Full planner, Now card and tiny steps</li>
                  <li><Check size={16} aria-hidden="true" /> Focus timer and saved study library</li>
                  <li><Check size={16} aria-hidden="true" /> 3 AI helps per day — explain, steps, quiz, cards</li>
                  <li><Check size={16} aria-hidden="true" /> Read-only Gmail, Calendar, Docs &amp; Classroom</li>
                  <li><Check size={16} aria-hidden="true" /> Works on iPhone, Android &amp; desktop</li>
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
                  <p>Unlimited study help for every class, every night. 7 days free.</p>
                </div>
                <ul className="lp-price-features">
                  <li><Check size={16} aria-hidden="true" /> <strong>Unlimited AI helps</strong> — no daily cap</li>
                  <li><Check size={16} aria-hidden="true" /> Photo questions with live vision AI</li>
                  <li><Check size={16} aria-hidden="true" /> All four study modes + follow-up questions</li>
                  <li><Check size={16} aria-hidden="true" /> Saved library and connected docs</li>
                  <li><Check size={16} aria-hidden="true" /> One Plus plan across every device</li>
                </ul>
                <Link href="/login?next=%2Fapp%2Fsettings" className="btn btn--coral btn--full">
                  Start 7-day free trial <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <p className="lp-price-fine">Cancel anytime. Save 42% with yearly billing.</p>
              </article>
            </div>

            <p className="lp-pricing-foot">
              <ShieldCheck size={15} aria-hidden="true" /> No ads for minors. No selling student data. Prices in USD.
              Cancel in two taps.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="lp-section lp-section--tint" id="faq">
          <div className="lp-container lp-faq-grid">
            <div>
              <p className="eyebrow">Questions, answered</p>
              <h2>
                Good to know
                <br />
                <em>before you start.</em>
              </h2>
              <p className="lp-faq-intro">
                Still curious? Try the demo — it takes one tap and uses demo data, so nothing is connected until you choose
                to.
              </p>
              <a href="/api/auth/demo?next=/app" className="btn btn--ink">
                Try the demo workspace <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
            <div className="lp-faq-list">
              <details open>
                <summary>What does Cue connect to?</summary>
                <p>
                  Built in: Gmail, Google Calendar, Google Docs/Drive and Google Classroom. Cue asks for read-only access,
                  so it can read schoolwork but can&apos;t send email, edit files or change your calendar. Outlook &amp;
                  Microsoft 365, Notion and Canvas are on the roadmap.
                </p>
              </details>
              <details>
                <summary>Is Cue just another homework-answer app?</summary>
                <p>
                  No. Ask Cue gives you a path to understanding: steps, a common trap, a quick check — plus quiz and
                  flashcard modes. It won&apos;t impersonate you, sit a live exam, or hand over answers without reasoning.
                </p>
              </details>
              <details>
                <summary>Does it work on my phone and computer?</summary>
                <p>
                  Yes. Cue is a fast, installable web app (PWA) that works in any modern browser on iPhone, Android,
                  Chromebook, Mac and Windows. Add it to your home screen or dock like an app.
                </p>
              </details>
              <details>
                <summary>Is it free? How does Plus work?</summary>
                <p>
                  The planner, focus timer, library and connectors are free, with 3 AI helps per day. Cue Plus is $4.99/mo
                  or $34.99/yr after a 7-day free trial and removes the cap, including live photo questions. Cancel anytime.
                </p>
              </details>
              <details>
                <summary>What happens to my data?</summary>
                <p>
                  Your work belongs to you. Cue doesn&apos;t sell student data or use it to train external AI models.
                  Disconnect Google at any time and Cue stops syncing. In this demo build, data is stored locally on the
                  server you run it on.
                </p>
              </details>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="lp-cta">
          <div className="lp-container lp-cta-inner">
            <div>
              <p className="eyebrow eyebrow--lime">Your next step is waiting</p>
              <h2>
                The assignment is already in your inbox.
                <br />
                <em>Let&apos;s make it smaller.</em>
              </h2>
            </div>
            <div className="lp-cta-actions">
              <Link href="/login" className="btn btn--lime btn--lg">
                Start studying free <ArrowRight size={18} aria-hidden="true" />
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
            <p>School, already sorted. Built for students who need a nudge — and the grown-ups who love them.</p>
          </div>
          <div className="lp-footer-cols">
            <div>
              <strong>Product</strong>
              <Link href="#product">Why Cue</Link>
              <Link href="#connectors">Connectors</Link>
              <Link href="#ask">Ask Cue</Link>
              <Link href="#pricing">Pricing</Link>
            </div>
            <div>
              <strong>Get started</strong>
              <Link href="/login">Log in</Link>
              <a href="/api/auth/demo?next=/app">Demo workspace</a>
              <Link href="/login?next=%2Fapp%2Fsettings">Cue Plus</Link>
            </div>
            <div>
              <strong>Roadmap</strong>
              <span>Outlook &amp; Microsoft 365</span>
              <span>Notion</span>
              <span>Canvas LMS</span>
              <span>Parent digest</span>
            </div>
          </div>
        </div>
        <div className="lp-container lp-footer-bottom">
          <span>© 2026 Cue. Built for students who need a nudge.</span>
          <span className="lp-footer-legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <span>Read-only connectors · No ads for minors</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
