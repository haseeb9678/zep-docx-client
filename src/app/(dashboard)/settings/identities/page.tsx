"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Link2,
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
import type { AuthIdentity } from "@/types/api";

const identityQueryKey = ["auth", "identities"] as const;


function IdentityRow({
  identity,
  onUnlink,
  pending,
}: {
  identity: AuthIdentity;
  onUnlink: (provider: string) => void;
  pending: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const providerName = identity.provider.charAt(0).toUpperCase() + identity.provider.slice(1);

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Link2 size={17} />
        </span>
        <div>
          <p className="text-sm font-medium">{providerName}</p>
          <p className="mt-1 text-sm text-muted-foreground">Linked {formatDate(identity.createdAt)}</p>
        </div>
      </div>
      {confirming ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Unlink {providerName}?</span>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => onUnlink(identity.provider)}>
            Unlink
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(true)}>
          Unlink
        </Button>
      )}
    </div>
  );
}

export default function IdentitySettings() {
  const queryClient = useQueryClient();
  const identitiesQuery = useQuery({
    queryKey: identityQueryKey,
    queryFn: authService.getIdentities,
  });
  const unlinkIdentityMutation = useMutation({
    mutationFn: async (provider: string) => {
      const unlinked = await authService.unlinkIdentity(provider);
      if (!unlinked) throw new Error("The server did not unlink this identity.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: identityQueryKey });
      toast.success("Identity unlinked.");
    },
    onError: showErrorToast,
  });

  return (
    <Card>
      <CardHeader>
        <SectionTitle icon={Link2} title="Connected identities" description="Manage the providers linked to your account." />
      </CardHeader>
      <CardContent>
        {identitiesQuery.isLoading ? (
          <SkeletonList rows={2} />
        ) : identitiesQuery.isError ? (
          <div role="alert" className="flex gap-2 py-4 text-sm text-destructive">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>Could not load identities. {getErrorMessage(identitiesQuery.error)}</span>
          </div>
        ) : identitiesQuery.data?.length ? (
          <div className="divide-y">
            {identitiesQuery.data.map((identity) => (
              <IdentityRow
                key={identity.id}
                identity={identity}
                pending={unlinkIdentityMutation.isPending}
                onUnlink={(provider) => unlinkIdentityMutation.mutate(provider)}
              />
            ))}
          </div>
        ) : (
          <EmptyState icon={Link2} title="No connected identities" description="There are no external sign-in identities linked to this account." />
        )}
      </CardContent>
    </Card>
  );
}
