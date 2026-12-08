"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { EnvelopeSetupWorkspace } from "@/features/envelopes/document-creation-workspace";
import { EnvelopeSetupPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function EnvelopeSetupPage() {
  const params = useParams<{ id: string }>();

  return (
    <Suspense fallback={<EnvelopeSetupPageSkeleton />}>
      <EnvelopeSetupWorkspace envelopeId={params.id} />
    </Suspense>
  );
}
