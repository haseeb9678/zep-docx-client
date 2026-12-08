import type { ReactNode } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";
import { FormSkeleton, Skeleton, SkeletonList } from "@/components/shared/skeleton";
import { IndeterminateProgress } from "@/components/shared/progress-indicators";

function PageLoading({ label }: { label: string; children?: ReactNode }) {
  return <IndeterminateProgress label={label} />;
}

function HeadingSkeleton({ withAction = true }: { withAction?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-64 max-w-[75vw]" />
        <Skeleton className="h-5 w-[min(36rem,82vw)]" />
      </div>
      {withAction && <Skeleton className="h-9 w-36 rounded-full" />}
    </div>
  );
}

export function OverviewPageSkeleton() {
  return (
    <PageLoading label="Loading workspace overview">
      <HeadingSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="rounded-2xl border bg-card p-5">
            <Skeleton className="size-10 rounded-xl" />
            <Skeleton className="mt-5 h-5 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-2xl border bg-card p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-6 h-48 w-full rounded-xl" />
        </div>
        <div className="rounded-2xl border bg-card p-6">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="mt-6 h-5 w-full" />
          <Skeleton className="mt-4 h-5 w-4/5" />
          <Skeleton className="mt-4 h-5 w-3/5" />
        </div>
      </div>
    </PageLoading>
  );
}

export function DocumentsPageSkeleton() {
  return (
    <PageLoading label="Loading documents">
      <HeadingSkeleton />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-11 w-64 max-w-full rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="rounded-xl border bg-card px-4">
        <div className="hidden h-11 items-center justify-between border-b md:flex">
          <Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-36" />
        </div>
        <SkeletonList rows={5} />
      </div>
    </PageLoading>
  );
}

export function EnvelopesPageSkeleton() {
  return (
    <PageLoading label="Loading envelopes preview">
      <HeadingSkeleton />
      <div className="flex flex-wrap justify-between gap-3 rounded-2xl border bg-card p-4">
        <Skeleton className="h-10 w-64 max-w-full rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-28 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card p-5">
        <div className="flex justify-between border-b pb-4">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="divide-y">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex items-center gap-4 py-5">
              <Skeleton className="size-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/5" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </PageLoading>
  );
}

export function TemplatesPageSkeleton() {
  return (
    <PageLoading label="Loading templates preview">
      <HeadingSkeleton />
      <div className="flex flex-wrap justify-between gap-3">
        <Skeleton className="h-10 w-56 max-w-full rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="rounded-2xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <Skeleton className="size-11 rounded-xl" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="mt-8 h-5 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
            <Skeleton className="mt-8 h-36 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </PageLoading>
  );
}

export function ContactsPageSkeleton() {
  return (
    <PageLoading label="Loading contacts preview">
      <HeadingSkeleton />
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-11 w-72 max-w-full rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="divide-y rounded-2xl border bg-card px-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 py-4">
            <Skeleton className="size-11 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="hidden h-8 w-24 rounded-lg sm:block" />
          </div>
        ))}
      </div>
    </PageLoading>
  );
}

export function SettingsPageSkeleton() {
  return (
    <PageLoading label="Loading account settings">
      <HeadingSkeleton withAction={false} />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <div className="rounded-2xl border bg-card p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56 max-w-full" />
              </div>
            </div>
            <div className="mt-7 space-y-5">
              {[0, 1, 2].map((item) => (
                <div key={item} className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ))}
            </div>
            <Skeleton className="ml-auto mt-6 h-10 w-32 rounded-xl" />
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-4 h-4 w-4/5" />
            <Skeleton className="mt-6 h-10 w-40 rounded-xl" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-2xl border bg-card p-6">
            <Skeleton className="h-5 w-44" />
            {[0, 1, 2].map((item) => (
              <div key={item} className="flex items-center gap-4 border-b py-5 last:border-0">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-8 w-20 rounded-lg" />
              </div>
            ))}
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <Skeleton className="h-5 w-40" />
            {[0, 1].map((item) => (
              <div key={item} className="flex items-center gap-4 border-b py-5 last:border-0">
                <Skeleton className="size-10 rounded-xl" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageLoading>
  );
}

export function EnvelopeDetailPageSkeleton() {
  return (
    <PageLoading label="Loading envelope details">
      <HeadingSkeleton />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-5">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-2xl border bg-card p-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="mt-4 h-4 w-4/5" />
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-4 border-b py-4 last:border-0">
                  <Skeleton className="size-10 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-7 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="space-y-5">
          <div className="rounded-2xl border bg-card p-6">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="mt-5 h-36 w-full rounded-xl" />
            <Skeleton className="mt-5 h-10 w-full rounded-xl" />
          </div>
          <div className="rounded-2xl border bg-card p-6">
            <Skeleton className="h-5 w-44" />
            {[0, 1].map((item) => <Skeleton key={item} className="mt-4 h-10 w-full rounded-xl" />)}
          </div>
        </div>
      </div>
    </PageLoading>
  );
}

export function PreparationPageSkeleton() {
  return (
    <PageLoading label="Loading PDF field editor">
      <HeadingSkeleton />
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden rounded-2xl border bg-card p-4 lg:block">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-5 h-10 w-full rounded-xl" />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-10 w-full rounded-xl" />)}
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex justify-between border-b p-4">
            <Skeleton className="h-9 w-36 rounded-xl" />
            <Skeleton className="h-9 w-36 rounded-xl" />
          </div>
          <div className="bg-muted/50 p-5">
            <Skeleton className="mx-auto h-[65vh] w-full max-w-3xl rounded-xl" />
          </div>
        </div>
      </div>
    </PageLoading>
  );
}

export function EnvelopeSetupPageSkeleton() {
  return (
    <PageLoading label="Loading document setup">
      <HeadingSkeleton />
      <div className="mx-auto max-w-3xl rounded-2xl border bg-card p-6">
        <Skeleton className="mb-6 h-6 w-40" />
        <FormSkeleton />
      </div>
    </PageLoading>
  );
}

export function SigningPageSkeleton() {
  return (
    <main className="min-h-dvh bg-background">
      <PageLoading label="Opening your agreement">
        <div className="flex h-16 items-center justify-between border-b bg-card px-5">
          <Skeleton className="h-8 w-32" /><Skeleton className="size-9" />
        </div>
        <div className="mx-auto mt-12 max-w-lg rounded-2xl border bg-card p-6 sm:p-8">
          <Skeleton className="size-12 rounded-xl" />
          <Skeleton className="mt-5 h-7 w-3/4" />
          <Skeleton className="mt-3 h-4 w-5/6" />
          <Skeleton className="mt-6 h-11 w-44" />
        </div>
      </PageLoading>
    </main>
  );
}

export function CompletedDocumentPageSkeleton() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <PageLoading label="Loading completed document">
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="flex items-center gap-3 border-b p-6">
            <Skeleton className="size-10 rounded-xl" />
            <div className="space-y-2"><Skeleton className="h-5 w-48" /><Skeleton className="h-4 w-32" /></div>
          </div>
          <div className="flex flex-wrap gap-3 p-6">
            <Skeleton className="h-10 w-44" /><Skeleton className="h-10 w-40" />
          </div>
        </div>
      </PageLoading>
    </main>
  );
}

export function RevisionsPageSkeleton() {
  return (
    <PageLoading label="Loading envelope revisions">
      <HeadingSkeleton />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border bg-card p-6">
          <Skeleton className="h-5 w-40" />
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="flex gap-4 border-b py-6 last:border-0">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-3">
                <div className="flex justify-between gap-3">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border bg-card p-6">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-5 h-32 w-full rounded-xl" />
          {[0, 1, 2].map((item) => <Skeleton key={item} className="mt-4 h-10 w-full rounded-xl" />)}
        </div>
      </div>
    </PageLoading>
  );
}

export function AuthPageSkeleton({
  mode,
  label,
  fieldCount,
}: {
  mode: "login" | "signup" | "recovery";
  label: string;
  fieldCount: number;
}) {
  return (
    <AuthShell mode={mode}>
      <PageLoading label={label}>
        <div className="mb-8 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
        {Array.from({ length: fieldCount }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="mx-auto h-4 w-48" />
      </PageLoading>
    </AuthShell>
  );
}

export function LandingPageSkeleton() {
  return <IndeterminateProgress label="Loading page" />;
}

export function OAuthCallbackSkeleton() {
  return (
    <main id="main-content" className="grid min-h-screen place-items-center bg-background px-6 py-12">
      <PageLoading label="Completing sign-in">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center">
          <Skeleton className="mx-auto size-12 rounded-2xl" />
          <Skeleton className="mx-auto mt-6 h-6 w-48" />
          <Skeleton className="mx-auto mt-3 h-4 w-full" />
          <Skeleton className="mx-auto mt-2 h-4 w-4/5" />
        </div>
      </PageLoading>
    </main>
  );
}
