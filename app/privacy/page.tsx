import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <header className="legal-nav">
        <div className="lp-container legal-nav-inner">
          <Logo href="/" />
          <Link href="/" className="quiet-link">
            <ArrowLeft size={15} aria-hidden="true" /> Back to MindWick
          </Link>
        </div>
      </header>
      <main className="lp-container legal-main">
        <p className="eyebrow">Your data</p>
        <h1>Privacy Policy</h1>
        <p className="legal-lede">
          MindWick helps students organize schoolwork and learn with AI. We collect only what we need to run that service, and we
          never sell student data. This policy explains what we collect, why, and the choices you have.
        </p>
        <p className="legal-meta">Last updated: December 31, 2026</p>

        <section className="legal-section">
          <h2>1. Who we are</h2>
          <p>
            MindWick (&ldquo;we,&rdquo; &ldquo;us&rdquo;) provides a study planner, study-help tool, and school-work connectors
            through this website and installable web app. For privacy questions or requests, contact{" "}
            <strong>support@mindwick.ai</strong>.
          </p>
        </section>

        <section className="legal-section">
          <h2>2. What we collect</h2>
          <ul>
            <li>
              <strong>Account details.</strong> If you continue with Google, we receive your name, email address, profile
              picture, and a Google account identifier. In demo mode we create a sample profile for you.
            </li>
            <li>
              <strong>School-work data you connect.</strong> With your permission, MindWick requests read-only access to Gmail,
              Google Calendar, Google Drive (including Google Docs, Sheets and Slides), and Google Classroom. We read the
              subject lines, senders, snippets, event times, document titles, recent Google Doc text excerpts, courses, and
              assignment due dates needed to show what is due. We do not send email, edit documents, delete files, or change
              your calendar. You can also connect Microsoft 365 (Outlook Mail, Calendar, OneDrive/Office files, Teams, To Do),
              Schoology, Canvas LMS or Moodle from Connectors; their OAuth tokens or access tokens are stored server-side
              only to provide the connectors you chose, and you can disconnect them in Connectors at any time.
            </li>
            <li>
              <strong>Content you create.</strong> Tasks, due dates, focus sessions, study questions, photos you submit, and
              AI responses are stored so your planner and Library work across devices.
            </li>
            <li>
              <strong>Billing details.</strong> Paid subscriptions are processed by Stripe. We receive plan status, billing
              interval, and a Stripe customer identifier. We never receive or store full card numbers.
            </li>
            <li>
              <strong>Technical data.</strong> A session cookie keeps you signed in. Hosting logs may record IP address,
              browser type, and timestamps for security and reliability.
            </li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>3. How we use information</h2>
          <ul>
            <li>To provide the planner, reminders, study help, Library, and connectors you request.</li>
            <li>To turn assignment emails, events, docs, and captures into suggested tasks and study steps.</li>
            <li>To process subscriptions, prevent abuse, and keep the service secure.</li>
            <li>To improve features using aggregated, de-identified usage information.</li>
          </ul>
          <p>
            We do not sell your personal information, use student data for behavioral advertising, or use your content to
            train external AI models.
          </p>
        </section>

        <section className="legal-section">
          <h2>4. AI processing</h2>
          <p>
            When you use Ask MindWick or the Homework tab, your question, an attached photo, and relevant grade/subject
            context are sent to the AI provider configured for this service to generate a response. When you use the
            Humanizer, the draft you paste, the tone you choose and (if you saved one) a short writing-voice profile note are
            sent to the same AI provider to produce the rewrite; MindWick does not save Humanizer drafts on the server and
            keeps only a daily usage count. Writing-voice samples you paste into Homework are analysed only in your browser
            and are never uploaded; only a short summary is stored on your device and sent with a rewrite request. If no AI
            provider is connected, these features use MindWick's built-in demo rules instead of sending your text to a third
            party. We require AI providers not to use your
            content to train their models. AI answers can be wrong; review them and ask a teacher when something matters.
            MindWick is designed to show reasoning and checks rather than hand over answers to copy.
          </p>
        </section>

        <section className="legal-section">
          <h2>5. Google user data and Limited Use</h2>
          <p>
            MindWick&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. We use Google user data only to provide or improve the user-facing
            features described here: showing schoolwork, building study tasks, and helping you study connected documents. We
            do not transfer Google user data to third parties except as necessary to provide the service (for example, an AI
            provider processing a question you submit), to comply with law, or as part of a merger/acquisition with user
            notice. We do not use Google user data for advertising.
          </p>
        </section>

        <section className="legal-section">
          <h2>6. Sharing</h2>
          <p>We share information only with service providers that help us run MindWick:</p>
          <ul>
            <li>Cloud hosting and storage providers that host the app and its database.</li>
            <li>Google, when you connect Google Workspace or sign in with Google.</li>
            <li>Our configured AI provider, to generate responses to your questions.</li>
            <li>Stripe, to process subscriptions and billing.</li>
            <li>Authorities when required by law or to protect safety and rights.</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>7. Retention and deletion</h2>
          <p>
            We keep your data while your account is active. You can export your data or delete your account in Settings. When
            you delete your account, we remove your profile, tasks, study history, focus logs, connector cache, and sessions,
            unless we need to keep limited records for legal, tax, or fraud-prevention reasons. Disconnecting Google stops
            syncing and clears cached Google content.
          </p>
        </section>

        <section className="legal-section">
          <h2>8. Security</h2>
          <p>
            We use encrypted connections (HTTPS), http-only session cookies, and read-only Google scopes. No service is
            perfectly secure; please use a unique password for your Google account and tell us promptly if you believe your
            MindWick account was accessed without permission.
          </p>
        </section>

        <section className="legal-section">
          <h2>9. Children&apos;s privacy</h2>
          <p>
            MindWick is designed for students in grades 6–12 and is not directed to children under 13 for independent use. We do
            not knowingly collect personal information from children under 13 without verifiable parental or school consent.
            Younger students should use MindWick through a parent, guardian, or school-managed account. If you believe a child
            under 13 created an account without consent, contact us and we will delete it.
          </p>
        </section>

        <section className="legal-section">
          <h2>10. Your choices and rights</h2>
          <p>
            You can access and update your profile in Settings, export your data, delete your account, disconnect Google at
            any time, or revoke MindWick&apos;s access from your Google Account permissions page. Depending on where you live, you
            may have additional rights to access, correct, delete, or restrict processing of your information. Contact us to
            exercise them.
          </p>
        </section>

        <section className="legal-section">
          <h2>11. Changes to this policy</h2>
          <p>
            We may update this policy as MindWick changes. If changes are material, we will notify you in the app or by email and
            update the date above.
          </p>
        </section>

        <div className="legal-footer">
          <Link href="/terms" className="btn btn--ghost">
            Read the Terms of Service
          </Link>
          <Link href="/" className="btn btn--ink">
            Back to MindWick
          </Link>
        </div>
      </main>
    </div>
  );
}
