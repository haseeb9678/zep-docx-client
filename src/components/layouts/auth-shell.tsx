"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock3, FileSignature, FileStack, FolderOpen, KeyRound, MailCheck, PenLine, Send, ShieldCheck } from "lucide-react";
import { useCallback, useSyncExternalStore, type ReactNode } from "react";
import { Brand, BrandMark } from "@/components/shared/brand";
import { useReducedMotionPreference } from "@/components/providers/accessibility-provider";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { getAuthFlowStepSnapshot, subscribeToPendingAuthOtp } from "@/features/auth/auth-otp-state";

export function AuthShell({
  children,
  mode,
  transitionKey = mode,
}: {
  children: ReactNode;
  mode: "login" | "signup" | "recovery";
  transitionKey?: string;
}) {
  const reduceMotion = useReducedMotionPreference();
  const subscribe = useCallback((onChange: () => void) => subscribeToPendingAuthOtp(onChange), []);
  const getStepSnapshot = useCallback(
    () => getAuthFlowStepSnapshot(mode === "signup" ? "signup" : "login"),
    [mode],
  );
  const step = useSyncExternalStore(subscribe, getStepSnapshot, () => "details");
  const asideContent = {
    login: {
      eyebrow: "Welcome back",
      title: "Pick up where you left off.",
      description: "Your agreements, signatures, and completed documents are ready in one place.",
      benefits: [
        { icon: FileStack, label: "Agreements in one place" },
        { icon: PenLine, label: "Stay on top of every signature" },
        { icon: Clock3, label: "A clear history for every document" },
      ],
    },
    signup: {
      eyebrow: "Create your account",
      title: "Move agreements forward.",
      description: "A simpler way to prepare, send, and track every agreement.",
      benefits: [
        { icon: FileSignature, label: "Create and send agreements" },
        { icon: Send, label: "Track signatures as they happen" },
        { icon: FolderOpen, label: "Keep every document organized" },
      ],
    },
    recovery: {
      eyebrow: "Account support",
      title: "Secure access, without the guesswork.",
      description: "Follow a secure, straightforward process to restore access to your account.",
      benefits: [
        { icon: ShieldCheck, label: "Private account recovery" },
        { icon: KeyRound, label: "Secure, one-time reset links" },
        { icon: MailCheck, label: "Help when you need it" },
      ],
    },
  }[mode];

  return (
    <div className="auth-grid-background relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 top-24 size-96 rounded-full bg-primary/[0.06] blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-40 size-[30rem] rounded-full bg-primary/[0.05] blur-3xl" />
      <header className="relative z-10 flex h-16 shrink-0 items-center justify-between border-b border-border/70 bg-card/85 px-4 backdrop-blur-md sm:px-8">
        <Brand />
        <div className="flex items-center gap-1">
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main-content"
        className="relative z-10 mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-[1120px] items-center justify-center px-3 py-4 sm:px-6 sm:py-5"
      >
        <div className="w-full overflow-clip" style={{ perspective: 2000 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={transitionKey}
              initial={reduceMotion ? false : { opacity: 0, rotateY: 58 }}
              animate={{ opacity: 1, rotateY: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, rotateY: -58 }}
              transition={{ duration: reduceMotion ? 0 : 0.38, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: "center center", transformStyle: "preserve-3d", backfaceVisibility: "hidden" }}
              className="grid gap-8 w-full overflow-hidden rounded-[1.65rem] border border-primary/10 bg-card shadow-[0_24px_70px_-28px_rgba(37,99,235,0.28)] lg:min-h-[min(520px,calc(100dvh-5rem))] lg:grid-cols-[0.88fr_1.12fr]"
            >
              <aside aria-labelledby="auth-promo-title" className="auth-promo-panel relative flex min-h-[172px] flex-col overflow-hidden bg-gradient-to-br from-primary/[0.045] via-accent/70 to-primary/[0.10] p-5 sm:min-h-[200px] sm:p-7 lg:min-h-0 lg:py-8 lg:pl-8 lg:pr-4">
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-20 size-72 rounded-full border-[34px] border-primary/[0.06]" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -right-12 size-48 rounded-full border-[28px] border-primary/[0.07]" />
                <div className="relative z-10 flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-2xl bg-primary p-2 shadow-md shadow-primary/20">
                    <BrandMark className="size-full" />
                  </span>
                  <span className="text-sm font-bold tracking-[-.03em] text-foreground">Zep <span className="text-primary">docx</span></span>
                </div>
                <div className="relative z-10 mt-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">{asideContent.eyebrow}</p>
                  <h2 id="auth-promo-title" className="mt-2 max-w-md text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
                    {asideContent.title}
                  </h2>
                  <p className="mt-3 hidden max-w-md text-sm leading-6 text-muted-foreground sm:block">
                    {asideContent.description}
                  </p>
                  <ul className="mt-5 hidden space-y-3 lg:block">
                    {asideContent.benefits.map(({ icon: Icon, label }) => (
                      <li key={label} className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-primary/10 bg-card/80 text-primary shadow-sm">
                          <Icon size={15} strokeWidth={1.8} />
                        </span>
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="relative z-10 mt-auto hidden w-fit items-center gap-2 rounded-full border border-primary/10 bg-card/70 px-3 py-2 text-xs font-medium text-muted-foreground shadow-sm lg:inline-flex">
                  <ShieldCheck size={14} className="text-primary" /> Secure document workflows
                </div>
              </aside>
              <section className="flex min-w-0 items-center justify-center p-5 sm:p-8 lg:justify-start lg:py-6 lg:pl-4 lg:pr-6">
                <div className="w-full max-w-[30rem]">
                  {mode === "signup" && (
                    <div aria-label="Authentication progress" className="mb-5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span aria-current={step === "details" ? "step" : undefined} className={step === "details" ? "font-semibold text-primary" : "text-muted-foreground"}>
                          1. Account details
                        </span>
                        <span aria-current={step === "verify" ? "step" : undefined} className={step === "verify" ? "font-semibold text-primary" : "text-muted-foreground"}>
                          2. Email code
                        </span>
                      </div>
                      <div aria-hidden="true" className="grid grid-cols-2 gap-2">
                        <span className="h-1 rounded-full bg-primary" />
                        <span className={`h-1 rounded-full ${step === "verify" ? "bg-primary" : "bg-muted"}`} />
                      </div>
                    </div>
                  )}
                  {children}
                </div>
              </section>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
