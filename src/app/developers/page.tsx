import type { Metadata } from "next";
import { SitePageShell } from "@/components/layouts/site-page-shell";
import { ApiShowcase } from "@/features/marketing/api-showcase";
import { canonical } from "@/lib/site-metadata";

export const metadata: Metadata = {
  title: "Developer API",
  description: "Use the Zep docx REST and GraphQL APIs to create and track agreements.",
  alternates: canonical("/developers"),
};

export default function DeveloperPage() {
  return <SitePageShell><div className="site-width grid gap-10 py-10 sm:py-16">
    <header className="max-w-2xl"><h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Build signing into your workflow</h1><p className="mt-4 text-lg leading-8 text-muted-foreground">Create a draft with REST and check its current state through GraphQL.</p></header>
    <section id="graphql" className="min-w-0 scroll-mt-8" aria-label="REST and GraphQL examples"><ApiShowcase /></section>
    <section className="dashboard-panel grid gap-5 sm:grid-cols-2">
      <div><h2 className="text-xl font-semibold">Authentication</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Send an authenticated user’s access token in the Authorization header for the example requests.</p></div>
      <div><h2 className="text-xl font-semibold">Safe retries</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">For envelope creation, reuse the same idempotency key and payload when retrying a request whose result is uncertain.</p></div>
    </section>
  </div></SitePageShell>;
}
