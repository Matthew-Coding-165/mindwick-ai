import type { Metadata } from "next";
import ConnectorsClient from "@/components/ConnectorsClient";

export const metadata: Metadata = { title: "Connectors" };

export default function ConnectorsPage() {
  return <ConnectorsClient />;
}
