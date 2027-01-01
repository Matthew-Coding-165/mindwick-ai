import { Suspense } from "react";
import type { Metadata } from "next";
import HomeworkClient from "@/components/HomeworkClient";

export const metadata: Metadata = { title: "Homework" };

export default function HomeworkPage() {
  return (
    <Suspense
      fallback={
        <div className="page">
          <div className="skeleton skeleton--hero" />
          <div className="skeleton skeleton--wide" />
        </div>
      }
    >
      <HomeworkClient />
    </Suspense>
  );
}
