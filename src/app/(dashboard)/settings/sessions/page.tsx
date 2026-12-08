"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  MonitorSmartphone,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { SectionTitle, formatDate } from "../settings-section";
import { SkeletonList } from "@/components/shared/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { authService } from "@/features/auth/auth-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import type { AuthSession } from "@/types/api";

const sessionQueryKey = ["auth", "sessions"] as const;

function SessionRow({
  session,
  onRevoke,
  pending,
}: {
  session: AuthSession;
  onRevoke: (id: string) => void;
  pending: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <MonitorSmartphone size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{session.userAgent || "Unknown device"}</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {session.ipAddress || "IP address unavailable"} · Started {formatDate(session.createdAt)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Expires {formatDate(session.expiresAt)}</p>
        </div>
      </div>
      {confirming ? (
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm text-muted-foreground">End this session?</span>
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => onRevoke(session.id)}
          >
            Revoke
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(true)}>
          Revoke
        </Button>
      )}
    </div>
  );
}

export default function SessionSettings() {
  const queryClient = useQueryClient();
  const sessionsQuery = useQuery({
    queryKey: sessionQueryKey,
    queryFn: authService.getSessions,
  });
  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const revoked = await authService.revokeSession(sessionId);
      if (!revoked) throw new Error("The server did not revoke the session.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueryKey });
      toast.success("Session revoked.");
    },
    onError: showErrorToast,
  });
  return (
    <Card>
      <CardHeader>
        <SectionTitle icon={ShieldCheck} title="Active sessions" description="Review devices and end individual sessions." />
      </CardHeader>
      <CardContent>
        {sessionsQuery.isLoading ? (
          <SkeletonList rows={2} />
        ) : sessionsQuery.isError ? (
          <div role="alert" className="flex gap-2 py-4 text-sm text-destructive">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>Could not load sessions. {getErrorMessage(sessionsQuery.error)}</span>
          </div>
        ) : sessionsQuery.data?.length ? (
          <div className="divide-y">
            {sessionsQuery.data.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                pending={revokeSessionMutation.isPending}
                onRevoke={(id) => revokeSessionMutation.mutate(id)}
              />
            ))}
          </div>
        ) : (
          <EmptyState icon={MonitorSmartphone} title="No active sessions found" description="The server returned no active session records." />
        )}
      </CardContent>
    </Card>
  );
}
