import type { Metadata } from "next";
import PlannerClient from "@/components/PlannerClient";

export const metadata: Metadata = { title: "Planner" };

export default function PlannerPage() {
  return <PlannerClient />;
}
