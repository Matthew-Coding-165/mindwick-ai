import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AppProvider from "@/components/AppProvider";
import AppShell from "@/components/AppShell";
import ConnectGate from "@/components/ConnectGate";
import { getCurrentUser } from "@/lib/auth";
import { getAppUrlFromHeaders, getClientConfig, toPublicUser } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workspace",
  robots: { index: false, follow: false },
};

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app");

  const publicUser = toPublicUser(user);
  // Compute the public origin on the server too so the gate's setup guide never flashes localhost.
  const requestHeaders = await headers();
  const config = getClientConfig(undefined, getAppUrlFromHeaders(requestHeaders));

  // Connection-first: a signed-in account outside the explicit sample-preview mode must have
  // BOTH school tools (Google) and the AI brain (NVIDIA or another configured provider)
  // connected before any workspace page is shown. Otherwise it sees only the two-step gate.
  const needsConnections = !user.isDemo && (!user.google || !config.aiConfigured);
  if (needsConnections) {
    return (
      <AppProvider initialUser={publicUser} initialConfig={config}>
        <ConnectGate />
      </AppProvider>
    );
  }

  return (
    <AppProvider initialUser={publicUser} initialConfig={config}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
