import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/figtree/wght.css";
import "./globals.css";
import "./app.css";
import PwaRegister from "@/components/PwaRegister";
import { THEME_IDS, THEME_STORAGE_KEY } from "@/lib/themes";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE_FULL, requestSiteUrl } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const base = await requestSiteUrl();
  return {
    metadataBase: new URL(base),
    title: {
      default: SITE_TITLE_FULL,
      template: `%s · ${SITE_NAME} AI`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    authors: [{ name: SITE_NAME, url: base }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "education",
    manifest: "/manifest.webmanifest",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    appleWebApp: {
      capable: true,
      title: SITE_NAME,
      statusBarStyle: "default",
    },
    icons: {
      icon: [
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#F4EFE4",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Applies the saved accent colour before first paint so there is no flash. */
const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t&&${JSON.stringify(THEME_IDS)}.indexOf(t)>-1){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){window.__mwInstallPrompt=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__mwInstallPrompt=e;window.dispatchEvent(new Event('mindwick:install-ready'));});})();",
          }}
        />
      </head>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
