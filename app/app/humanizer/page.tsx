import type { Metadata } from "next";
import HumanizerClient from "@/components/HumanizerClient";

export const metadata: Metadata = { title: "AI Humanizer" };

export default function HumanizerPage() {
  return <HumanizerClient />;
}
