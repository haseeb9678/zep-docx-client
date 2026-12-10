"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { RequiredMark } from "@/components/shared/required-mark";
import { Input } from "@/components/ui/input";
import { clientEnv } from "@/lib/env";

export function NewsletterForm() {
  const [pending, setPending] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState("");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const email = new FormData(event.currentTarget).get("email")?.toString().trim();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`${clientEnv.apiUrl.replace(/\/$/, "")}/api/v1/newsletter/subscriptions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.status === 204) {
        setSubscribed(true);
      } else if (response.status === 400 || response.status === 422) {
        setError("Enter a valid email address.");
      } else if (response.status === 429) {
        setError("Too many attempts. Try again in a few minutes.");
      } else {
        setError("Signup is temporarily unavailable. Try again later.");
      }
    } catch {
      setError("Couldn’t reach the signup service. Try again.");
    } finally {
      setPending(false);
    }
  }

  return <form className="min-w-0" onSubmit={subscribe}>
    {subscribed ? <p role="status" className="flex min-h-12 items-center gap-2.5 rounded-xl border border-success/25 bg-card px-4 py-3 text-sm font-medium text-success">
      <CheckCircle2 size={19} className="shrink-0" aria-hidden="true" /> Thanks. We received your signup request.
    </p> : <>
      <div className="grid gap-2 min-[480px]:grid-cols-[minmax(0,1fr)_auto]">
        <label className="min-w-0">
          <span className="mb-1.5 block text-sm font-medium">Email address<RequiredMark /></span>
          <Input type="email" name="email" autoComplete="email" placeholder="you@example.com" className="h-12 bg-card" required maxLength={320} readOnly={pending} />
        </label>
        <Button className="gradient-action h-12 self-end rounded-xl px-5" type="submit" disabled={pending}>
          {pending ? "Subscribing…" : "Subscribe"}<ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">You can unsubscribe from any update.</p>
    </>}
    {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
  </form>;
}
