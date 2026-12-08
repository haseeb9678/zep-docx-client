"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { FileText, History, LoaderCircle, Mail, PenLine, RotateCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SkeletonList } from "@/components/shared/skeleton";
import { activityService } from "@/features/activity/activity-service";
import { getErrorMessage } from "@/lib/graphql-client";

const eventLabels: Record<string, string> = {
  DOCUMENT_ADDED: "Document uploaded",
  ENVELOPE_CREATED: "Draft created",
  ENVELOPE_SENT: "Document issued",
  ENVELOPE_REVISION_ISSUED: "New revision issued",
  FIELD_BATCH_SAVED: "Field configuration updated",
  SIGNING_INVITATION_REQUESTED: "Invitation queued",
  SIGNING_INVITATION_ACCEPTED: "Invitation accepted by email provider",
  SIGNING_INVITATION_FAILED: "Invitation processing failed",
  SIGNING_DOCUMENT_ACCESS_AUTHORIZED: "Document access authorized",
  COMPLETION_EMAIL_ACCEPTED: "Completion email accepted by provider",
  COMPLETION_EMAIL_FAILED: "Completion email delivery failed",
  RECIPIENT_ACTION_EMAIL_ACCEPTED: "Signing update accepted by email provider",
  RECIPIENT_ACTION_EMAIL_FAILED: "Signing update email failed",
  SIGNED_DOCUMENT_PUBLISHED: "Final PDF published",
  SIGNING_COMPLETED: "Signing completed",
  SIGNING_DECLINED: "Signing declined",
  ENVELOPE_FINALIZED: "Envelope finalized",
};

function eventPresentation(eventType: string) {
  if (eventType.startsWith("SIGNING_INVITATION") || eventType.includes("_EMAIL_")) return { category: "Email", Icon: Mail };
  if (eventType.startsWith("RECIPIENT")) return { category: "Recipient", Icon: Users };
  if (eventType.startsWith("SIGN") || eventType.includes("CONSENT")) return { category: "Signing", Icon: PenLine };
  if (/^(SIGNED_DOCUMENT|DOCUMENT|FIELD|PDF|AUDIT_CERTIFICATE)/.test(eventType)) return { category: "Document", Icon: FileText };
  return { category: "Envelope", Icon: History };
}

function eventTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown time" : format(date, "PPp");
}

export function EnvelopeActivityPanel({
  envelopeId,
  polling = false,
}: {
  envelopeId: string;
  polling?: boolean;
}) {
  const query = useInfiniteQuery({
    queryKey: ["envelopes", envelopeId, "activity"],
    queryFn: ({ pageParam }) => activityService.listEnvelopeActivity(envelopeId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : undefined,
    refetchInterval: polling ? 5_000 : false,
  });
  const items = [...new Map(query.data?.pages.flatMap((page) =>
    page.items.map((item) => [item.id, item] as const)) ?? []).values()];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-primary">
            <History size={17} />
          </span>
          <h2 className="self-center font-semibold">Document activity</h2>
        </div>
        {query.isError && (
          <Button size="icon" variant="ghost" aria-label="Retry activity" onClick={() => void query.refetch()}>
            <RotateCw size={15} />
          </Button>
        )}
      </div>

      {query.isLoading ? (
        <div className="mt-3" role="status" aria-label="Loading envelope activity">
          <SkeletonList />
        </div>
      ) : query.isError ? (
        <p role="alert" className="mt-5 text-sm text-destructive">{getErrorMessage(query.error)}</p>
      ) : items.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">No activity has been recorded yet.</p>
      ) : (
        <ol className="relative mt-5 before:absolute before:bottom-4 before:left-4 before:top-4 before:border-l">
          {items.map((item) => {
            const { category, Icon } = eventPresentation(item.eventType);
            const details = Object.entries(item.metadata)
              .map(([key, value]) => `${key.replaceAll(/([A-Z])/g, " $1").toLowerCase()}: ${String(value)}`)
              .join(" · ");
            return (
              <li key={item.id} className="relative flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-card bg-accent text-primary">
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-medium capitalize">
                      {eventLabels[item.eventType] ?? item.eventType.toLowerCase().replaceAll("_", " ")}
                      {item.recipientName && <span className="font-normal text-muted-foreground"> · {item.recipientName}</span>}
                    </p>
                    <time className="text-xs text-muted-foreground" dateTime={item.createdAt}>{eventTime(item.createdAt)}</time>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {category} · {item.actorName}
                    {item.revisionNumber !== null && ` · Revision ${item.revisionNumber}`}
                  </p>
                  {(details || item.ipAddress || item.userAgent) && (
                    <details className="mt-2 text-xs text-muted-foreground">
                      <summary className="cursor-pointer font-medium">Event details</summary>
                      {details && <p className="mt-1 break-words">{details}</p>}
                      {item.ipAddress && <p className="mt-1 break-all">Client IP: {item.ipAddress}</p>}
                      {item.userAgent && <p className="mt-1 break-words">User agent: {item.userAgent}</p>}
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {query.hasNextPage && (
        <Button className="mt-4 w-full" size="sm" variant="outline" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {query.isFetchingNextPage && <LoaderCircle size={14} className="animate-spin" />}
          {query.isFetchingNextPage ? "Loading…" : "Load older activity"}
        </Button>
      )}
    </Card>
  );
}
