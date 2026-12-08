"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Check, ChevronDown, FileText, MailCheck, PenLine, Send, Shapes } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/shared/skeleton";
import { Button } from "@/components/ui/button";
import { authService } from "@/features/auth/auth-service";
import { DocumentRows, NewDocumentButton } from "@/features/envelopes/documents-workspace";
import { useEnvelopeList } from "@/features/envelopes/envelope-hooks";
import { useTemplateList } from "@/features/templates/template-hooks";
import { useCurrentUser } from "@/features/users/user-hooks";
import { showErrorToast } from "@/lib/toast-notifications";

export default function DashboardPage() {
  const { data: user } = useCurrentUser();
  const recent = useEnvelopeList({ first: 6 });
  const completed = useEnvelopeList({ first: 20, status: "COMPLETED" });
  const templates = useTemplateList({ first: 1, status: "ACTIVE" });
  const resend = useMutation({
    mutationFn: authService.resendVerificationEmail,
    onSuccess: () => toast.success("Verification email requested."),
    onError: showErrorToast,
  });
  const documents = recent.data?.items ?? [];
  const tasks = [
    {
      title: "Sign a document yourself", icon: PenLine, href: "/envelopes/new",
      description: "Add yourself as a signer and complete the agreement.",
      done: Boolean(user && completed.data?.items.some(({ recipients }) => {
        const actors = recipients.filter(({ role }) => role !== "CC");
        return actors.length === 1 && actors[0]?.role === "SIGNER" && actors[0].status === "SIGNED"
          && actors[0].email.toLowerCase() === user.email.toLowerCase();
      })),
    },
    {
      title: "Send a document for signing", icon: Send, href: "/envelopes/new",
      description: "Upload a PDF, assign fields, and issue it for signing.",
      done: documents.some(({ currentRevisionId }) => Boolean(currentRevisionId)) || Boolean(completed.data?.items.length),
    },
    {
      title: "Create a reusable template", icon: Shapes, href: "/templates",
      description: "Save a document and its field layout for future agreements.",
      done: Boolean(templates.data?.items.length),
    },
  ];
  const progress = tasks.filter(({ done }) => done).length;

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-5 rounded-2xl border border-primary/15 bg-accent/65 p-6 sm:p-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{user?.firstName ? `Welcome, ${user.firstName}` : "Overview"}</h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Prepare PDFs for signature and follow each agreement through completion.</p>
        </div>
        <NewDocumentButton />
      </section>

      {user && !user.emailVerifiedAt && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-warning/30 bg-warning/5 p-4">
          <p className="flex items-center gap-2 text-sm"><MailCheck size={18} className="text-warning" /> Verify {user.email} to keep your account up to date.</p>
          <Button size="sm" variant="outline" disabled={resend.isPending} onClick={() => resend.mutate()}>{resend.isPending ? "Requesting…" : "Resend verification"}</Button>
        </section>
      )}

      <section aria-labelledby="recent-documents">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="recent-documents" className="text-xl font-semibold tracking-tight">Recent documents</h2>
          <Button size="sm" variant="ghost" asChild><Link href="/envelopes">View documents <ArrowRight size={16} /></Link></Button>
        </div>
        {recent.isPending ? (
          <div className="grid gap-2" role="status" aria-label="Loading recent documents">{[0, 1, 2].map((index) => <Skeleton key={index} className="h-16 rounded-xl" />)}</div>
        ) : recent.isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5">
            <p role="alert" className="text-sm text-destructive">Could not load recent documents.</p>
            <Button size="sm" variant="outline" onClick={() => void recent.refetch()}>Retry</Button>
          </div>
        ) : documents.length ? <DocumentRows items={documents} /> : (
          <div className="rounded-xl border bg-card p-5"><EmptyState icon={FileText} title="No documents yet" description="Get started with a PDF or a saved template." action={<NewDocumentButton />} /></div>
        )}
      </section>

      <details className="group rounded-xl border bg-card" open>
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 focus-visible:ring-2 focus-visible:ring-ring sm:px-5">
          <span className="flex-1 font-semibold">Getting started</span>
          <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted sm:block" aria-hidden="true"><span className="block h-full bg-primary" style={{ width: `${progress / tasks.length * 100}%` }} /></span>
          <span className="text-xs text-muted-foreground">{progress} of {tasks.length} complete</span>
          <ChevronDown size={17} className="text-muted-foreground group-open:rotate-180" />
        </summary>
        <ul className="divide-y border-t">
          {tasks.map(({ title, icon: Icon, href, description, done }) => (
            <li key={title}>
              <Link href={href} prefetch={false} className="flex items-center gap-3 p-4 hover:bg-muted/45 sm:px-5">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${done ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>
                  {done ? <Check size={17} aria-label="Complete" /> : <Icon size={17} aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs leading-5 text-muted-foreground">{description}</span></span>
                <ArrowRight size={16} className="text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

