import { Suspense } from "react";
import type { Metadata } from "next";
import SuggestionsClient from "@/components/SuggestionsClient";

export const metadata: Metadata = { title: "Suggestions" };

export default function SuggestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <SuggestionsClient />
    </Suspense>
  );
}
