"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Brand } from "@/components/shared/brand";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";
import { SiteFooter } from "@/components/shared/site-footer";
import { Skeleton } from "@/components/shared/skeleton";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { useReducedMotionPreference } from "@/components/providers/accessibility-provider";
import { useCurrentUser } from "@/features/users/user-hooks";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth-store";

const links = [
  { label: "Product", href: "#product" },
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Security", href: "#security" },
];

function WorkspaceAvatar({
  user,
}: {
  user: {
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
  } | undefined;
}) {
  return (
    <Link
      href="/dashboard"
      aria-label={user?.firstName ? `Open ${user.firstName}'s workspace` : "Open your workspace"}
      title="Open your workspace"
      className="inline-flex rounded-full ring-offset-2 transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <UserAvatar
        firstName={user?.firstName}
        lastName={user?.lastName}
        avatarUrl={user?.avatarUrl}
        className="size-10"
      />
    </Link>
  );
}

export function MarketingHeader() {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotionPreference();
  const authStatus = useAuthStore((state) => state.status);
  const userQuery = useCurrentUser();
  const user = userQuery.data;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="flex h-[76px] w-full items-center justify-between px-[clamp(1.25rem,4vw,4rem)]">
        <Brand />
        <nav className="hidden shrink-0 items-center gap-5 xl:gap-8 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="whitespace-nowrap text-sm font-medium text-muted-foreground transition hover:text-foreground">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <AccessibilityControls />
          <ThemeToggle />
          {authStatus === "authenticated" ? <WorkspaceAvatar user={user} /> : authStatus === "initializing" ? (
            <Skeleton className="size-10 rounded-full" />
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild><Link href="/login">Sign in</Link></Button>
              <Button size="sm" asChild><Link href="/signup">Get started <ArrowUpRight size={15} /></Link></Button>
            </>
          )}
        </div>
        <div className="flex items-center gap-1 lg:hidden">
          <AccessibilityControls />
          <ThemeToggle />
          {authStatus === "authenticated" && <WorkspaceAvatar user={user} />}
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            className="overflow-hidden border-t bg-background px-5 py-4 lg:hidden"
            aria-label="Mobile navigation"
          >
            <div className="grid w-full gap-1">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-muted"
                >
                  {link.label}
                </a>
              ))}
              {authStatus === "authenticated" ? (
                <Link
                  href="/dashboard"
                  onClick={() => setOpen(false)}
                  className="mt-2 flex items-center gap-3 rounded-xl border bg-card p-3 text-sm font-semibold text-foreground"
                >
                  <UserAvatar firstName={user?.firstName} lastName={user?.lastName} avatarUrl={user?.avatarUrl} />
                  Open your workspace
                  <ArrowUpRight size={16} className="ml-auto" />
                </Link>
              ) : authStatus === "initializing" ? (
                <Skeleton className="mt-2 h-12 w-full rounded-xl" />
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Button variant="outline" asChild><Link href="/login">Sign in</Link></Button>
                  <Button asChild><Link href="/signup">Get started</Link></Button>
                </div>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export function MarketingFooter() {
  return <SiteFooter />;
}
