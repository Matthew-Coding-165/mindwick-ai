import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Plug, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import Logo from "@/components/Logo";
import BrandLogo from "@/components/BrandLogo";
import { getCurrentUser } from "@/lib/auth";
import { isGoogleConfigured } from "@/lib/config";
import { sanitizeNext } from "@/lib/http";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_not_configured:
    "Google sign-in isn't set up yet. Use “Set up Google connectors” below, or preview the sample workspace.",
  google_denied:
    "Google sign-in was cancelled. If you didn't cancel it, check your Gmail is added as a Test user in Google Cloud (step 4 of the guide), then try again.",
  google_state: "That sign-in link expired. Close this page and click Continue with Google again.",
  google_redirect:
    "Google says the redirect address doesn't match. In Google Cloud → Clients, paste the exact address from step 6 of the guide (it ends with /api/auth/google/callback), save, then try again.",
  google_client:
    "Google didn't recognise the Client ID or secret. Copy both again from Google Cloud → Clients (create a new Web application client if you need to) and paste them in step 6.",
  google_grant:
    "Google's sign-in expired or was already used. Click Continue with Google again. If it keeps happening, check your Gmail is in Test users (step 4) and your redirect address matches (step 6).",
  google_org_internal:
    "That Google account isn't in the organisation that owns this app. Use the account you set it up with, or set User type to External in Google Cloud → Audience.",
  google_admin:
    "Your Google Workspace admin has blocked this app. Ask your admin, or try a personal Gmail account.",
  google_failed:
    "Google sign-in couldn't finish. Click Continue with Google again. If it still fails, re-check steps 4–6 of the Google setup guide.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const errorCode = typeof sp.error === "string" ? sp.error : "";
  const next = sanitizeNext(typeof sp.next === "string" ? sp.next : null);
  const user = await getCurrentUser();
  if (user && !errorCode) redirect(next);

  const configured = isGoogleConfigured();
  const encodedNext = encodeURIComponent(next);
  const errorMessage = errorCode
    ? ERRORS[errorCode] ?? "Sign-in hit a snag. Please try again."
    : "";

  return (
    <main className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-top">
          <Logo href="/" light />
          <Link href="/" className="auth-back">
            Back home
          </Link>
        </div>

        <div className="auth-pitch">
          <p className="eyebrow eyebrow--lime">Never wonder what&apos;s next.</p>
          <h1>
            Stop juggling <em>five</em> apps before you can start one assignment.
          </h1>
          <p className="auth-pitch-sub">
            MindWick connects your school tools, finds what&apos;s due, and turns it into one small next step — with study help
            that teaches instead of just answering.
          </p>

          <ul className="auth-points">
            <li>
              <span>
                <Plug size={17} aria-hidden="true" />
              </span>
              <div>
                <strong>Built-in connectors</strong>
                <p>Gmail, Calendar, Docs and Classroom — read together to spot tests.</p>
              </div>
            </li>
            <li>
              <span>
                <Sparkles size={17} aria-hidden="true" />
              </span>
              <div>
                <strong>Ask MindWick anything</strong>
                <p>Steps, quizzes and flashcards from text or a photo.</p>
              </div>
            </li>
            <li>
              <span>
                <ShieldCheck size={17} aria-hidden="true" />
              </span>
              <div>
                <strong>Built for real students</strong>
                <p>No shame streaks, no answer-dumping. Phone, tablet or computer.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="auth-connectors" aria-label="Built-in connectors">
          <span className="auth-connector">
            <BrandLogo name="gmail" size={18} flat /> Gmail
          </span>
          <span className="auth-connector">
            <BrandLogo name="calendar" size={18} flat /> Calendar
          </span>
          <span className="auth-connector">
            <BrandLogo name="docs" size={18} flat /> Docs
          </span>
          <span className="auth-connector">
            <BrandLogo name="classroom" size={18} flat /> Classroom
          </span>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <p className="eyebrow">Welcome to MindWick</p>
          <h2>Connect your school tools.</h2>
          <p className="auth-card-sub">
            Sign in with Google so MindWick can read your Gmail, Calendar, Docs and Classroom (read-only). Then add a free
            NVIDIA key so it can think — we show you every click.
          </p>

          {errorMessage && (
            <div className="auth-error" role="alert">
              <TriangleAlert size={17} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {configured ? (
            <>
              <a href={`/api/auth/google?next=${encodedNext}`} className="btn btn--google btn--full">
                <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2.5 24 .5 14.6.5 6.5 5.9 2.6 13.7l7.8 6.1C12.3 13.7 17.6 9.5 24 9.5Z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.7 7l7.6 5.9c4.4-4.1 6.8-10.1 6.8-17.4Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.4 28.2A14.6 14.6 0 0 1 9.6 24c0-1.5.3-2.9.8-4.2l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.6Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 47.5c6.2 0 11.5-2 15.3-5.6l-7.6-5.9c-2 1.4-4.6 2.3-7.7 2.3-6.4 0-11.7-4.2-13.6-10.1l-7.8 6.6C6.5 42.1 14.6 47.5 24 47.5Z"
                  />
                </svg>
                Continue with Google
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <p className="auth-scope-note">
                Read-only access. MindWick never sends email, edits files or changes your calendar. Next: connect a free
                NVIDIA key (about 2 minutes).
              </p>
              <div className="auth-divider">
                <span>just looking?</span>
              </div>
              <a href={`/api/auth/demo?next=${encodedNext}`} className="auth-preview-link">
                Preview the sample workspace (not connected)
              </a>
            </>
          ) : (
            <>
              <p className="auth-setup-note">
                <strong>Google sign-in isn&apos;t set up on this site yet.</strong> MindWick needs your school tools before it
                can read and help, so connect Google first (about 5 minutes, only once), then sign in with Google. Tip: on a
                phone or iPad this works — or do the one-time setup on a computer, then come back here and tap Continue with
                Google.
              </p>
              <a href="/api/auth/demo?next=%2Fapp%2Fconnectors" className="btn btn--ink btn--full">
                Set up Google connectors
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <p className="auth-demo-note">
                For the site owner: opens the preview workspace → Connectors, where the 6-step guide saves your Google keys
                once for every device.
              </p>
              <div className="auth-divider">
                <span>or</span>
              </div>
              <a href={`/api/auth/demo?next=${encodedNext}`} className="auth-preview-link">
                Preview the sample workspace (not connected)
              </a>
            </>
          )}

          <ul className="auth-trust">
            <li>
              <CheckCircle2 size={14} aria-hidden="true" /> Nothing is shown until Google + your free NVIDIA key are connected
            </li>
            <li>
              <CheckCircle2 size={14} aria-hidden="true" /> Works on iPhone, Android, Chromebook &amp; desktop
            </li>
          </ul>
        </div>

        <p className="auth-legal">
          By continuing, you agree to use MindWick for learning — not to cheat or share another student&apos;s work.
        </p>
      </div>
    </main>
  );
}
