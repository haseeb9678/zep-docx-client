import type { Metadata } from "next";
import { SitePageShell } from "@/components/layouts/site-page-shell";
import { canonical } from "@/lib/site-metadata";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Find keyboard controls and display preferences available in Zep docx.",
  alternates: canonical("/accessibility"),
};

export default function AccessibilityPage() {
  return <SitePageShell><article className="site-width max-w-3xl space-y-7 py-10 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Accessibility in Zep docx</h1>
    <p className="text-lg leading-8 text-muted-foreground">Open the accessibility menu at the bottom of each page to adjust text size, spacing, contrast, link styling, focus indicators, motion, and theme.</p>
    <section className="dashboard-panel"><h2 className="text-xl font-semibold">Keyboard navigation</h2><p className="mt-2 leading-7 text-muted-foreground">Use Tab to reach interactive controls and Esc to close dialogs. Use “Skip to main content” at the top of a page to bypass navigation.</p></section>
    <section className="dashboard-panel"><h2 className="text-xl font-semibold">Dashboard activity</h2><p className="mt-2 leading-7 text-muted-foreground">Open the activity chart’s data table to read the same counts by date.</p></section>
  </article></SitePageShell>;
}
