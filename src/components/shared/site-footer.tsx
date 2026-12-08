"use client";

import { ArrowRight, ArrowUp, Mail } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Brand } from "@/components/shared/brand";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { NewsletterForm } from "@/features/marketing/newsletter-form";
import { IntegrationStrip } from "@/features/marketing/integration-strip";

const subscribeToYear = () => () => {};
const getCurrentYear = () => String(new Date().getUTCFullYear());
const getServerYear = () => "";

const groups = [
  ["Product", [["Features", "/#features"], ["Document editor", "/#demo"], ["Templates", "/#templates"], ["Security", "/#security"]]],
  ["Solutions", [["Human resources", "/#solutions"], ["Legal and sales", "/#solutions"], ["Business operations", "/#solutions"]]],
  ["Developers", [["REST API", "/developers"], ["GraphQL API", "/developers#graphql"], ["Integration examples", "/#developers"]]],
  ["Resources", [["FAQ", "/#faq"], ["Compare products", "/#comparison"], ["Accessibility", "/accessibility"]]],
] as const;

function FooterLinks({ links }: { links: (typeof groups)[number][1] }) {
  return <ul className="space-y-2.5 text-sm text-muted-foreground">
    {links.map(([label, href]) => <li key={label}><Link href={href} className="footer-link transition-colors hover:text-primary">{label}</Link></li>)}
  </ul>;
}

export function SiteFooter({ showNewsletter = false }: { showNewsletter?: boolean }) {
  const year = useSyncExternalStore(subscribeToYear, getCurrentYear, getServerYear);

  return <footer className="site-footer">
    {showNewsletter && <IntegrationStrip />}
    {showNewsletter && <section className="site-width pt-8 sm:pt-12" aria-labelledby="newsletter-heading">
      <div className="newsletter-panel grid items-center gap-5 lg:grid-cols-[1fr_minmax(0,.85fr)] lg:gap-9">
        <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-primary/15 bg-card text-primary"><Mail size={21} aria-hidden="true" /></span>
          <div><h2 id="newsletter-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">Get Zep docx updates</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">New features and tips for preparing and sending agreements, delivered by email.</p></div>
        </div>
        <NewsletterForm />
      </div>
    </section>}
    <div className="site-width grid gap-7 py-9 lg:grid-cols-[1.5fr_repeat(4,minmax(0,1fr))] lg:gap-7 lg:py-12">
      <div>
        <Brand />
        <p className="mt-3 max-w-64 text-sm leading-6 text-muted-foreground">Prepare agreements, collect signatures, and keep a record of every step.</p>
        <Link href="/login" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-primary hover:underline">Open workspace <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
      {groups.map(([name, links]) => <nav key={name} aria-label={name} className="hidden lg:block">
        <h2 className="mb-4 text-sm font-semibold">{name}</h2><FooterLinks links={links} />
      </nav>)}
      <nav aria-label="Footer navigation" className="lg:hidden">
        <Accordion type="multiple" className="divide-y border-y">
          {groups.map(([name, links]) => <AccordionItem key={name} value={name}>
            <AccordionTrigger className="min-h-12 px-0 sm:px-0">{name}</AccordionTrigger>
            <AccordionContent className="px-0 pb-4 sm:px-0"><FooterLinks links={links} /></AccordionContent>
          </AccordionItem>)}
        </Accordion>
      </nav>
    </div>
    <div className="border-t"><div className="site-width flex flex-wrap items-center justify-between gap-3 py-4 pr-12 text-xs text-muted-foreground">
      <span>© {year} Zep docx</span>
      <a href="#main-content" className="flex min-h-10 items-center gap-1.5 rounded-md hover:text-primary"><ArrowUp size={14} aria-hidden="true" /> Back to top</a>
    </div></div>
  </footer>;
}
