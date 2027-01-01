import { Suspense } from "react";
import type { Metadata } from "next";
import SettingsClient from "@/components/SettingsClient";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <SettingsClient />
    </Suspense>
  );
}
