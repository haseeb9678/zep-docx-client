"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, History, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useEnvelopeDetail } from "@/features/envelopes/envelope-hooks";
import { invitationStatusLabel, revisionService } from "@/features/revisions/revision-service";
import type { RevisionSummary } from "@/features/revisions/revision-service";
import { getErrorMessage } from "@/lib/graphql-client";

function formatIssuedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}

export default function EnvelopeRevisionsPage() {
  const params = useParams<{ id: string }>();
  const envelopeId = params.id;
  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(null);
  const [page, setPage] = useState<{ after?: string; history: string[] }>({ history: [] });
  const envelopeQuery = useEnvelopeDetail(envelopeId);
  const revisionsQuery = useQuery({
    queryKey: ["envelopes", envelopeId, "revisions", page.after],
    queryFn: () => revisionService.list(envelopeId, 20, page.after),
  });
  const detailQuery = useQuery({
    queryKey: ["envelopes", envelopeId, "revision", selectedRevisionId],
    queryFn: () => revisionService.get(envelopeId, selectedRevisionId ?? ""),
    enabled: Boolean(selectedRevisionId),
  });
  const revisions = revisionsQuery.data?.items ?? [];

  if (envelopeQuery.isError) {
    return <Card className="p-5"><p role="alert" className="text-sm text-destructive">{getErrorMessage(envelopeQuery.error)}</p></Card>;
  }

  return (
    <>
      <div className="mb-5">
        <Link href={`/envelopes/${envelopeId}`} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Envelope details
        </Link>
      </div>
      <PageHeading
        eyebrow="Immutable snapshots"
        title="Revision history"
        description={envelopeQuery.data?.title ?? "Issued versions and recipient status for this envelope."}
        action={<Badge tone="muted"><ShieldCheck size={13} /> Server records</Badge>}
      />

      <Card className="mb-5 p-4 text-sm leading-6 text-muted-foreground">
        Issued revision snapshots are immutable. Changes to a draft or working envelope do not rewrite previously issued content.
      </Card>

      {revisionsQuery.isLoading ? (
        <Card className="h-48 animate-pulse bg-muted/50" />
      ) : revisionsQuery.isError ? (
        <Card className="p-5">
          <p role="alert" className="text-sm text-destructive">{getErrorMessage(revisionsQuery.error)}</p>
          <Button className="mt-4" size="sm" variant="outline" onClick={() => void revisionsQuery.refetch()}>Retry</Button>
        </Card>
      ) : revisions.length === 0 ? (
        <EmptyState icon={History} title="No issued revisions" description="A revision is created when a valid envelope is sent." />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Card className="divide-y p-2">
            {revisions.map((revision: RevisionSummary) => (
              <button
                key={revision.id}
                type="button"
                className={`flex w-full items-start justify-between gap-4 rounded-xl p-4 text-left transition hover:bg-muted/50 ${selectedRevisionId === revision.id ? "bg-muted/70" : ""}`}
                onClick={() => setSelectedRevisionId(revision.id)}
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    Revision {revision.revisionNumber}
                    {revision.isCurrent && <Badge tone="success">Current</Badge>}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">Issued {formatIssuedAt(revision.issuedAt)}</span>
                  <span className="mt-2 block text-xs text-muted-foreground">{revision.workflowStatus.replaceAll("_", " ")}</span>
                </span>
                <span className="shrink-0 text-right text-xs text-muted-foreground">Config v{revision.configurationVersion}</span>
              </button>
            ))}
            <div className="flex items-center justify-between p-3">
              <Button
                size="sm"
                variant="outline"
                disabled={page.history.length === 0 || revisionsQuery.isFetching}
                onClick={() => {
                  const history = page.history.slice(0, -1);
                  setPage({ history, after: history.at(-1) });
                }}
              >
                <ChevronLeft size={14} /> Previous
              </Button>
              <span className="text-xs text-muted-foreground">Page {page.history.length + 1}</span>
              <Button
                size="sm"
                variant="outline"
                disabled={!revisionsQuery.data?.pageInfo.hasNextPage || !revisionsQuery.data.pageInfo.endCursor || revisionsQuery.isFetching}
                onClick={() => {
                  const after = revisionsQuery.data?.pageInfo.endCursor;
                  if (!after) return;
                  setPage({ after, history: [...page.history, after] });
                }}
              >
                Next <ChevronRight size={14} />
              </Button>
            </div>
          </Card>
          <Card className="min-h-72 p-5">
            {!selectedRevisionId ? (
              <EmptyState icon={History} title="Select a revision" description="Review its immutable snapshot hashes and recipient statuses." />
            ) : detailQuery.isLoading ? (
              <div className="h-40 animate-pulse rounded-xl bg-muted" />
            ) : detailQuery.isError ? (
              <p role="alert" className="text-sm text-destructive">{getErrorMessage(detailQuery.error)}</p>
            ) : detailQuery.data ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Revision {detailQuery.data.revisionNumber}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Issued {formatIssuedAt(detailQuery.data.issuedAt)}</p>
                  </div>
                  <Badge tone={detailQuery.data.isCurrent ? "success" : "muted"}>{detailQuery.data.workflowStatus.replaceAll("_", " ")}</Badge>
                </div>
                {detailQuery.data.reason && <p className="mt-4 rounded-lg bg-muted/40 p-3 text-sm">{detailQuery.data.reason}</p>}
                <dl className="mt-5 space-y-3 text-xs">
                  <div><dt className="font-semibold">Content SHA-256</dt><dd className="mt-1 break-all font-mono text-muted-foreground">{detailQuery.data.contentHash}</dd></div>
                  <div><dt className="font-semibold">Snapshot SHA-256</dt><dd className="mt-1 break-all font-mono text-muted-foreground">{detailQuery.data.snapshotHash}</dd></div>
                </dl>
                <div className="mt-5 border-t pt-4">
                  <h3 className="text-sm font-semibold">Revision recipients</h3>
                  <div className="mt-2 divide-y">
                    {detailQuery.data.recipients.map((recipient) => (
                      <div key={recipient.id} className="py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            <span className="font-medium">{recipient.name}</span>
                            <span className="ml-2 text-xs text-muted-foreground">{recipient.email} · {recipient.role} · order {recipient.signingOrder + 1}</span>
                          </span>
                          <Badge tone={recipient.status === "COMPLETED" ? "success" : recipient.status === "DECLINED" ? "warning" : "muted"}>
                            {recipient.status}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Email: <strong className="font-medium text-foreground">
                              {invitationStatusLabel(recipient.invitationEmailStatus)}
                            </strong>
                          </span>
                          {recipient.invitationEmailAcceptedAt && <span>Accepted by provider {formatIssuedAt(recipient.invitationEmailAcceptedAt)}</span>}
                          {recipient.invitedAt && <span>Invitation created {formatIssuedAt(recipient.invitedAt)}</span>}
                          {recipient.viewedAt && <span>Signing link opened {formatIssuedAt(recipient.viewedAt)}</span>}
                          {recipient.completedAt && <span className="font-medium text-success">Completed {formatIssuedAt(recipient.completedAt)}</span>}
                          {recipient.declinedAt && <span className="font-medium text-warning">Declined {formatIssuedAt(recipient.declinedAt)}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </Card>
        </div>
      )}
    </>
  );
}
