import { Suspense } from "react";
import type { Metadata } from "next";
import FocusClient from "@/components/FocusClient";

export const metadata: Metadata = { title: "Focus" };

export default function FocusPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <FocusClient />
    </Suspense>
  );
}
