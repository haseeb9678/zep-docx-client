"use client";

import type { ReactNode } from "react";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";
import { Brand } from "@/components/shared/brand";
import { SiteFooter } from "@/components/shared/site-footer";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function SitePageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-20 w-full items-center justify-between border-b bg-background/90 px-[clamp(1.25rem,4vw,4rem)] backdrop-blur-xl">
        <Brand />
        <div className="flex items-center gap-1">
          <AccessibilityControls />
          <ThemeToggle />
        </div>
      </header>
      <main id="main-content" className="w-full flex-1 py-8">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
