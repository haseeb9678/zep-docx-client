import { Suspense } from "react";
import { CompletedDocumentWorkspace } from "@/features/completion/completed-document-workspace";
import { CompletedDocumentPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function CompletedDocumentPage() {
  return (
    <Suspense fallback={<CompletedDocumentPageSkeleton />}>
      <CompletedDocumentWorkspace />
    </Suspense>
  );
}
