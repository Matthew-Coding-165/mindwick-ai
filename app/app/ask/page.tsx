import { Suspense } from "react";
import type { Metadata } from "next";
import AskClient from "@/components/AskClient";

export const metadata: Metadata = { title: "Ask MindWick" };

export default function AskPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <AskClient />
    </Suspense>
  );
}
