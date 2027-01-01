import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/figtree/wght.css";
import "./globals.css";
import "./app.css";
import PwaRegister from "@/components/PwaRegister";

const appUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Cue — School, already sorted.",
    template: "%s · Cue",
  },
  description:
    "Cue connects your Gmail, Calendar, Docs and Classroom, turns what's due into one next step, and gives step-by-step study help that teaches — not just answers.",
  applicationName: "Cue",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Cue",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Cue — School, already sorted.",
    description:
      "Your school tools, connected. What's due, turned into one calm next step. Study help that teaches, not just answers.",
    type: "website",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F4EFE4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
