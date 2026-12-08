"use client";

import * as MenuPrimitive from "@radix-ui/react-navigation-menu";
import { ArrowRight, Braces, ChevronDown, CircleHelp, Layers3, Menu, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/shared/brand";
import { SiteFooter } from "@/components/shared/site-footer";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuthStore } from "@/stores/auth-store";

const groups = [
  { title: "Product", icon: Layers3, links: [
    ["Overview", "A complete agreement workspace", "#product"], ["Features", "Prepare, route and track documents", "#features"], ["Explore the demo", "Try a sample agreement", "#demo"],
  ] },
  { title: "Solutions", icon: UsersRound, links: [
    ["Use cases", "Find a workflow for your team", "#solutions"], ["Sample templates", "Explore common agreements", "#templates"],
  ] },
  { title: "Developers", icon: Braces, links: [
    ["API examples", "REST and GraphQL contracts", "#developers"], ["API documentation", "Request and response reference", "/developers"],
  ] },
  { title: "Resources", icon: CircleHelp, links: [
    ["Security", "Review access and evidence controls", "#security"], ["Compare", "Compare documented capabilities", "#comparison"], ["FAQ", "Answers to common questions", "#faq"],
  ] },
] as const;

export function MarketingHeader() {
  const [open, setOpen] = useState(false);
  const [desktop, setDesktop] = useState("");
  const status = useAuthStore((state) => state.status);
  const actions = (close?: () => void) => status === "authenticated" ? (
    <Button asChild className="gradient-action"><Link href="/dashboard" onClick={close}>Workspace <ArrowRight size={15} /></Link></Button>
  ) : <><Button asChild variant="ghost"><Link href="/login" onClick={close}>Sign in</Link></Button>
    <Button asChild className="gradient-action"><Link href="/signup" onClick={close}>Get started <ArrowRight size={15} /></Link></Button></>;

  return <header className="marketing-header sticky top-0 z-40 border-b border-border/75 bg-card/90 backdrop-blur-xl">
    <div className="site-width flex min-h-[70px] items-center justify-between gap-3">
      <Brand />
      <MenuPrimitive.Root aria-label="Main navigation" value={desktop} onValueChange={setDesktop} className="relative hidden lg:block">
        <MenuPrimitive.List className="flex items-center gap-0.5">
          {groups.map(({ title, links }) => <MenuPrimitive.Item key={title} value={title} className="relative">
            <MenuPrimitive.Trigger className="group flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:text-primary">
              {title}<ChevronDown size={13} className="transition-transform group-data-[state=open]:rotate-180" />
            </MenuPrimitive.Trigger>
            <MenuPrimitive.Content className="select-menu absolute left-0 top-full w-65 rounded-2xl border bg-popover p-2 shadow-xl">
              {links.map(([label, description, href]) => <MenuPrimitive.Link key={href} asChild>
                <Link href={href.startsWith("#") ? "/" + href : href} onClick={() => setDesktop("")} className="block rounded-lg px-3 py-2 hover:bg-muted">
                  <span className="block text-sm font-semibold">{label}</span><span className="text-xs text-muted-foreground">{description}</span>
                </Link>
              </MenuPrimitive.Link>)}
            </MenuPrimitive.Content>
          </MenuPrimitive.Item>)}
        </MenuPrimitive.List>
      </MenuPrimitive.Root>
      <div className="hidden items-center gap-1 lg:flex">{actions()}</div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu size={19} /></Button></DialogTrigger>
        <DialogContent className="marketing-mobile-nav left-auto right-0 top-0 flex h-dvh max-h-none w-[min(100%,25rem)] translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-card p-0">
          <DialogTitle asChild><div className="flex h-17 shrink-0 items-center border-b px-5"><Brand /></div></DialogTitle><DialogDescription className="sr-only">Site navigation</DialogDescription>
          <nav aria-label="Mobile site navigation" className="min-h-0 flex-1 overflow-auto px-4 py-5">
            <Accordion type="single" collapsible className="grid gap-2">
              {groups.map(({ title, icon: Icon, links }) => <AccordionItem key={title} value={title} className="rounded-xl border border-transparent data-[state=open]:border-border data-[state=open]:bg-muted/55">
                <AccordionTrigger className="min-h-12 justify-start gap-3 rounded-xl px-3 hover:bg-accent sm:px-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon size={17} aria-hidden="true" /></span>
                  <span className="flex-1">{title}</span>
                </AccordionTrigger>
                <AccordionContent className="px-3 pb-2 sm:px-3">
                  <ul className="ml-4 border-l border-primary/20 pl-3">{links.map(([label, description, href]) => <li key={href}><Link onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 hover:bg-card hover:text-primary" href={href.startsWith("#") ? "/" + href : href}>
                    <span className="block text-sm font-medium text-foreground">{label}</span><span className="block text-xs leading-5">{description}</span>
                  </Link></li>)}</ul>
                </AccordionContent>
              </AccordionItem>)}
            </Accordion>
          </nav>
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{actions(() => setOpen(false))}</div>
        </DialogContent>
      </Dialog>
    </div>
  </header>;
}
export function MarketingFooter() { return <SiteFooter showNewsletter />; }

