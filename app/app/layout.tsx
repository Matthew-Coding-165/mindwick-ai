import { redirect } from "next/navigation";
import type { Metadata } from "next";
import AppProvider from "@/components/AppProvider";
import AppShell from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { getClientConfig, toPublicUser } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workspace",
  robots: { index: false, follow: false },
};

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/app");

  return (
    <AppProvider initialUser={toPublicUser(user)} initialConfig={getClientConfig()}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
