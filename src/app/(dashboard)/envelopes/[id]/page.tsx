"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { EnvelopeWorkspace } from "@/features/envelopes/envelope-workspace";

export default function EnvelopePage() {
  const params = useParams<{ id: string }>();
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-muted" />}>
      <EnvelopeWorkspace envelopeId={params.id} />
    </Suspense>
  );
}
