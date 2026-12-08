"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton } from "@/components/shared/skeleton";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";
import { useCurrentUser } from "@/features/users/user-hooks";

export default function WorkspacePasswordRecoveryPage() {
  const profile = useCurrentUser();
  return <Card className="max-w-xl">
    <CardContent className="p-5 sm:p-7">
      {profile.isPending ? <FormSkeleton /> : profile.data ? (
        <ForgotPasswordForm key={profile.data.id} accountEmail={profile.data.email} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="alert" className="text-sm text-destructive">Could not load your account email.</p>
          <Button size="sm" variant="outline" onClick={() => void profile.refetch()}>Try again</Button>
        </div>
      )}
    </CardContent>
  </Card>;
}
