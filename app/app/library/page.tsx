import { Suspense } from "react";
import type { Metadata } from "next";
import LibraryClient from "@/components/LibraryClient";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <LibraryClient />
    </Suspense>
  );
}
