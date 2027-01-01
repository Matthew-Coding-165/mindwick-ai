import type { Metadata } from "next";
import DashboardClient from "@/components/DashboardClient";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return <DashboardClient />;
}
