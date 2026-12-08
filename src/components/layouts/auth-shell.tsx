import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, FileSignature, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";
import { SiteFooter } from "@/components/shared/site-footer";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export function AuthShell({
  children,
  mode,
}: {
  children: ReactNode;
  mode: "login" | "signup" | "recovery";
}) {
  const asideContent = {
    login: {
      eyebrow: "Welcome back",
      title: "Keep your agreements moving.",
      description: "Sign in to manage your account and explore the Zep Docx workspace.",
    },
    signup: {
      eyebrow: "Create your account",
      title: "A clearer way to work with agreements.",
      description: "Start with a secure account. Document workflows are presented as previews in this development app.",
    },
    recovery: {
      eyebrow: "Account support",
      title: "A secure reset, without the guesswork.",
      description: "Use the reset link sent to your email to choose a new password.",
    },
  }[mode];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-20 w-full items-center justify-between px-[clamp(1.25rem,4vw,4rem)]">
        <Brand />
        <div className="flex items-center gap-1">
          <AccessibilityControls />
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main-content"
        className="grid w-full flex-1 gap-10 px-[clamp(1.25rem,4vw,4rem)] pb-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(26rem,0.95fr)] lg:items-center lg:gap-12 lg:pb-16"
      >
        <aside className="relative hidden min-h-[600px] overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-50 via-white to-blue-50 p-10 text-foreground shadow-xl shadow-black/[0.06] dark:from-slate-950 dark:via-slate-900 dark:to-blue-950 lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute -right-32 -top-32 size-96 rounded-full bg-blue-200/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 -left-28 size-96 rounded-full bg-sky-200/25 blur-3xl" />
          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">{asideContent.eyebrow}</p>
            <h2 className="mt-5 max-w-lg text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">{asideContent.title}</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-muted-foreground">{asideContent.description}</p>
          </div>
          <div className="relative rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium">
                <FileSignature size={17} /> Workspace preview
              </span>
              <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
                Sample
              </span>
            </div>
            <div className="mt-5 rounded-xl bg-card p-5 text-card-foreground shadow-xl">
              <div className="h-2 w-24 rounded bg-muted-foreground/30" />
              <div className="mt-5 h-2 w-4/5 rounded bg-muted" />
              <div className="mt-2 h-2 w-full rounded bg-muted" />
              <div className="mt-2 h-2 w-3/4 rounded bg-muted" />
              <div className="mt-7 flex items-end justify-between border-t pt-4">
                <div>
                  <p className="text-xs text-muted-foreground">Signature field</p>
                  <p className="mt-1 font-serif text-lg italic text-foreground">Alex Morgan</p>
                </div>
                <span className="grid size-8 place-items-center rounded-full bg-muted text-foreground">
                  <Check size={16} />
                </span>
              </div>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck size={16} className="text-success" /> Visual preview only — no document is sent or signed.
            </p>
          </div>
          <div className="relative flex items-center justify-between text-sm text-muted-foreground">
            <span>Zep Docx Development Client</span>
            <Link href="/" className="inline-flex items-center gap-1 hover:text-primary">
              Back to home <ArrowUpRight size={15} />
            </Link>
          </div>
        </aside>
        <section className="mx-auto w-full max-w-[42rem] py-8 lg:justify-self-center lg:py-12">
          {children}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
