"use client";

import * as MenuPrimitive from "@radix-ui/react-navigation-menu";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/shared/brand";
import { SiteFooter } from "@/components/shared/site-footer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuthStore } from "@/stores/auth-store";

const groups = [
  { title: "Product", links: [
    ["Overview", "A complete agreement workspace", "#product"], ["Features", "Prepare, route and track documents", "#features"], ["Explore the demo", "Try a sample agreement", "#demo"],
  ] },
  { title: "Solutions", links: [
    ["Use cases", "Find a workflow for your team", "#solutions"], ["Sample templates", "Explore common agreements", "#templates"],
  ] },
  { title: "Developers", links: [
    ["API examples", "REST and GraphQL contracts", "#developers"], ["API documentation", "Request and response reference", "/developers"],
  ] },
  { title: "Resources", links: [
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
            <MenuPrimitive.Content className="absolute left-0 top-full w-60 rounded-xl border bg-popover p-2 shadow-xl">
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
        <DialogContent className="marketing-mobile-nav left-auto right-0 top-0 h-dvh max-h-none w-[min(100%,24rem)] translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-card p-5">
          <DialogTitle><Brand /></DialogTitle><DialogDescription className="sr-only">Site navigation</DialogDescription>
          <nav aria-label="Mobile site navigation" className="grid gap-4">
            {groups.map(({ title, links }) => <div key={title}><p className="mb-1 px-2 text-xs font-semibold text-muted-foreground">{title}</p>
              {links.map(([label, , href]) => <Link key={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-2 text-sm font-medium hover:bg-muted" href={href.startsWith("#") ? "/" + href : href}>{label}</Link>)}
            </div>)}
          </nav>
          <div className="flex flex-wrap gap-2 border-t pt-4">{actions(() => setOpen(false))}</div>
        </DialogContent>
      </Dialog>
    </div>
  </header>;
}
export function MarketingFooter() { return <SiteFooter />; }

