import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="legal-page">
      <header className="legal-nav">
        <div className="lp-container legal-nav-inner">
          <Logo href="/" />
          <Link href="/" className="quiet-link">
            <ArrowLeft size={15} aria-hidden="true" /> Back to Kokako
          </Link>
        </div>
      </header>
      <main className="lp-container legal-main">
        <p className="eyebrow">Using Kokako</p>
        <h1>Terms of Service</h1>
        <p className="legal-lede">
          These terms govern your use of Kokako. By using Kokako, you agree to them. If you are under 18, a parent or guardian
          should review them with you.
        </p>
        <p className="legal-meta">Last updated: December 31, 2026</p>

        <section className="legal-section">
          <h2>1. The service</h2>
          <p>
            Kokako is a study organizer and learning assistant. It connects to school tools you choose, turns schoolwork into
            tasks and steps, provides focus tools, and generates study explanations, quizzes, and flashcards. Kokako is a study
            aid, not a tutor, school official, or substitute for your own work.
          </p>
        </section>

        <section className="legal-section">
          <h2>2. Accounts</h2>
          <p>
            You must provide accurate information and keep your sign-in method secure. You are responsible for activity on
            your account. Kokako is intended for students in grades 6–12; students under 18 should use it with a parent or
            guardian&apos;s involvement, and children under 13 may use it only through a parent-, guardian-, or school-managed
            account with appropriate consent.
          </p>
        </section>

        <section className="legal-section">
          <h2>3. Academic integrity</h2>
          <p>Kokako is built to help you learn, not to help you cheat. You agree not to use Kokako to:</p>
          <ul>
            <li>impersonate you on graded work, exams, applications, or admissions materials;</li>
            <li>get answers during a live exam, quiz, or other assessment where outside help is not allowed;</li>
            <li>violate your school&apos;s academic integrity policy or applicable law.</li>
          </ul>
          <p>
            Kokako&apos;s AI is instructed to show reasoning and checks rather than simply supply answers, but you remain
            responsible for how you use any output and for following your teacher&apos;s rules.
          </p>
        </section>

        <section className="legal-section">
          <h2>4. Subscriptions and billing</h2>
          <p>
            Kokako offers a free plan and a paid Kokako Plus subscription (currently $4.99 per month or $34.99 per year in the
            United States, with a 7-day free trial where offered). Prices are shown at checkout and may vary by region.
            Subscriptions renew automatically until cancelled.
          </p>
          <ul>
            <li>
              Payments are processed by Stripe. By subscribing, you authorize recurring charges to your payment method.
            </li>
            <li>
              Cancel at any time through the billing portal or the payment method you used. Cancellation stops future
              charges; access continues through the end of the current billing period unless law requires otherwise.
            </li>
            <li>
              Trial reminders are shown before the first charge. You can cancel before the trial ends to avoid being charged.
            </li>
            <li>
              Except where required by law, fees are non-refundable. If you are charged in error, contact support and we will
              review it.
            </li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>5. Third-party services and connectors</h2>
          <p>
            Kokako works with Google Workspace, Stripe, AI providers, and hosting providers. Your use of those services is also
            governed by their terms. Connector access is read-only and can be disconnected at any time. Google sign-in and
            data use are also subject to Google&apos;s permissions and policies.
          </p>
        </section>

        <section className="legal-section">
          <h2>6. AI outputs</h2>
          <p>
            AI can make mistakes, miss context, or produce incomplete reasoning. Always check important answers against your
            class materials or with a teacher. Kokako does not guarantee grades, test scores, admissions outcomes, or that an
            answer is correct.
          </p>
        </section>

        <section className="legal-section">
          <h2>7. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul>
            <li>interfere with, disrupt, or attempt to gain unauthorized access to Kokako or other users&apos; accounts;</li>
            <li>upload malware or use Kokako to harass, threaten, or harm anyone;</li>
            <li>scrape, resell, or reverse engineer the service except as allowed by law;</li>
            <li>use Kokako in a way that violates the rights of others or applicable law.</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>8. Your content</h2>
          <p>
            You keep ownership of the content you submit. You give Kokako a limited license to host, process, and display that
            content solely to provide the service, including sending questions to our AI provider and syncing with connected
            Google services you authorize. Our privacy policy explains how we handle your information.
          </p>
        </section>

        <section className="legal-section">
          <h2>9. Disclaimers and limitation of liability</h2>
          <p>
            Kokako is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, to the fullest
            extent permitted by law. We do not warrant that the service will be uninterrupted, error-free, or that AI output
            will be accurate. To the fullest extent permitted by law, Kokako&apos;s total liability for any claim relating to
            the service is limited to the greater of the amount you paid Kokako in the 12 months before the claim or $50. These
            limits do not apply where prohibited by law.
          </p>
        </section>

        <section className="legal-section">
          <h2>10. Termination and changes</h2>
          <p>
            You may stop using Kokako and delete your account at any time. We may suspend or end access if these terms are
            violated or if needed to protect students, users, or the service. We may update these terms; material changes
            will be noted in the app with an updated date. Continued use after changes means you accept the updated terms.
          </p>
        </section>

        <section className="legal-section">
          <h2>11. Contact</h2>
          <p>Questions about these terms? Contact <strong>support@kokako.ai</strong>.</p>
        </section>

        <div className="legal-footer">
          <Link href="/privacy" className="btn btn--ghost">
            Read the Privacy Policy
          </Link>
          <Link href="/" className="btn btn--ink">
            Back to Kokako
          </Link>
        </div>
      </main>
    </div>
  );
}
