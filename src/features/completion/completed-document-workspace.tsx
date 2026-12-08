"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, FileCheck2, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { CompletedDocumentPageSkeleton } from "@/components/shared/page-loading-skeletons";
import { CircularProgress, LinearProgress } from "@/components/shared/progress-indicators";
import { Skeleton } from "@/components/shared/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { fileService } from "@/features/files/file-service";
import { finalizationService } from "@/features/finalization/finalization-service";
import { getErrorMessage } from "@/lib/graphql-client";

const PdfPageCanvas = dynamic(
  () => import("@/features/fields/pdf-page-canvas").then((module) => module.PdfPageCanvas),
  { ssr: false, loading: () => <Skeleton className="mx-auto h-[60vh] max-w-3xl" /> },
);

type CompletionAction = "view" | "download" | "certificate";

export function CompletedDocumentWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [accessToken] = useState(() => searchParams.get("token"));
  const linkViewId = useId();
  const completion = useQuery({
    queryKey: ["completion-link", linkViewId],
    queryFn: () => finalizationService.completionLinkInfo(accessToken!),
    enabled: Boolean(accessToken),
    retry: false,
    gcTime: 0,
    refetchInterval: ({ state }) => {
      if (state.error) return state.errorUpdateCount >= 8 ? 15_000 : 3_000;
      if (state.data?.finalizationStatus === "PROCESSING") return 1_000;
      if (state.data?.finalizationStatus === "PENDING") return 3_000;
      return false;
    },
    refetchIntervalInBackground: false,
  });
  const info = completion.data;
  const ready = info?.signedDocumentAvailable && info.finalizationStatus === "COMPLETED";
  const [busyAction, setBusyAction] = useState<CompletionAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    if (accessToken && searchParams.has("token")) {
      router.replace("/completed", { scroll: false });
    }
  }, [accessToken, router, searchParams]);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const openPreview = async () => {
    if (!accessToken) return;
    setBusyAction("view");
    setError(null);
    try {
      const artifact = await finalizationService.completionArtifactDownload(accessToken, "SIGNED_PDF", false);
      const objectUrl = await fileService.fetchPdf(artifact.url);
      setPreviewUrl(objectUrl);
      setPageNumber(1);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setBusyAction(null);
    }
  };

  const downloadArtifact = async (action: "download" | "certificate") => {
    if (!accessToken) return;
    setBusyAction(action);
    setError(null);
    try {
      const artifact = await finalizationService.completionArtifactDownload(
        accessToken,
        action === "certificate" ? "AUDIT_CERTIFICATE" : "SIGNED_PDF",
      );
      const link = document.createElement("a");
      link.href = artifact.url;
      link.download = artifact.filename;
      link.rel = "noreferrer";
      document.body.append(link);
      link.click();
      link.remove();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setBusyAction(null);
    }
  };

  if (!accessToken) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-12">
        <Card className="p-6">
          <CardHeader className="p-0">
            <CardTitle className="text-xl">Completed document link unavailable</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">Open the private link from your completion email. It may have expired or already been removed from the address bar.</p>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (completion.isPending) return <CompletedDocumentPageSkeleton />;

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-4 border-b sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-success/10 text-success">
                <ShieldCheck size={20} />
              </span>
              <div>
                <CardTitle className="text-xl">{ready ? "Your document is ready!" : "Agreement status"}</CardTitle>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {info ? `${info.title} · Revision ${info.revisionNumber}`
                    : "This private access link is invalid, expired, or no longer authorized."}
                </p>
              </div>
            </div>
            {ready && (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-success">
                <CheckCircle2 size={16} /> Signed document ready
              </span>
            )}
          </CardHeader>

          <div className="space-y-5 p-5 sm:p-6">
            {info && ready ? (
              <>
                <div className="flex flex-wrap gap-3">
                  <Button type="button" onClick={() => void openPreview()} disabled={busyAction !== null}>
                    {busyAction === "view" ? <CircularProgress label="Opening signed PDF" /> : <Eye size={16} />}
                    View completed document
                  </Button>
                  <Button type="button" variant="outline" onClick={() => void downloadArtifact("download")} disabled={busyAction !== null}>
                    {busyAction === "download" ? <CircularProgress label="Preparing download" /> : <Download size={16} />}
                    Download signed PDF
                  </Button>
                  {info.canDownloadAuditCertificate && (
                    <Button type="button" variant="outline" onClick={() => void downloadArtifact("certificate")} disabled={busyAction !== null}>
                      {busyAction === "certificate" ? <CircularProgress label="Preparing certificate download" /> : <FileCheck2 size={16} />}
                      Download audit certificate
                    </Button>
                  )}
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  This link grants access only to the completed revision and expires automatically. Storage download links are regenerated when you request an artifact.
                </p>
                {previewUrl && (
                  <section className="overflow-hidden rounded-xl border" aria-label="Completed document preview">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
                      <p className="text-sm font-medium">Page {pageNumber} of {pageCount || "…"}</p>
                      <div className="flex gap-2">
                        <Button type="button" size="icon" variant="outline" aria-label="Previous PDF page" disabled={pageNumber <= 1} onClick={() => setPageNumber((current) => Math.max(1, current - 1))}>
                          <ChevronLeft size={16} />
                        </Button>
                        <Button type="button" size="icon" variant="outline" aria-label="Next PDF page" disabled={pageNumber >= pageCount} onClick={() => setPageNumber((current) => Math.min(pageCount, current + 1))}>
                          <ChevronRight size={16} />
                        </Button>
                      </div>
                    </div>
                    <div className="max-h-[78vh] overflow-auto bg-muted/40 p-3 sm:p-6">
                      <PdfPageCanvas
                        fileUrl={previewUrl}
                        pageNumber={pageNumber}
                        onPageCount={(count) => {
                          setPageCount(count);
                          setPageNumber((current) => Math.min(current, count));
                        }}
                      />
                    </div>
                  </section>
                )}
              </>
            ) : info ? (
              <div className="space-y-3 rounded-xl border bg-muted/35 p-4 text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  {["PENDING", "PROCESSING"].includes(info.finalizationStatus) && <CircularProgress label="Preparing completed documents" />}
                  <p role="status" className="min-w-0 flex-1">
                    {info.finalizationStatus === "FAILED" ? "Your signature is saved, but document preparation needs attention. Contact the sender."
                      : info.finalizationStatus === "NOT_REQUIRED" ? "Your signing is recorded and the agreement is waiting for the remaining recipients."
                      : info.processingMessage}
                  </p>
                  {info.finalizationStatus !== "NOT_REQUIRED" && (
                    <span className="tabular-nums text-muted-foreground">{info.progressPercent}%</span>
                  )}
                </div>
                {["PENDING", "PROCESSING"].includes(info.finalizationStatus) && (
                  <>
                    <LinearProgress value={info.progressPercent} label="Completed document generation progress" />
                    <p className="text-xs text-muted-foreground">
                      Stage: {info.processingStage.replaceAll("_", " ").toLowerCase()}
                      {info.attemptCount > 0 ? ` · Attempt ${info.attemptCount}` : ""}
                    </p>
                  </>
                )}
                {info.finalizationStatus === "NOT_REQUIRED" && (
                  <p className="text-xs text-muted-foreground">
                    {info.completedRecipientCount} of {info.requiredRecipientCount} required recipients have completed signing.
                  </p>
                )}
                <Button size="sm" variant="outline" disabled={completion.isFetching} onClick={() => void completion.refetch()}>Check document status</Button>
              </div>
            ) : (
              <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                {completion.error ? getErrorMessage(completion.error) : "This private access link is invalid or expired."}
              </p>
            )}
            {error && info && (
              <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>
            )}
          </div>
        </Card>
      </div>
    </main>
  );
}
