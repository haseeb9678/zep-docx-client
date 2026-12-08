import type { Metadata } from "next";
import { MarketingPage } from "@/features/marketing/marketing-page";
import { canonical } from "@/lib/site-metadata";

export const metadata: Metadata = { alternates: canonical("/") };

export default function Home() {
  return <MarketingPage />;
}
