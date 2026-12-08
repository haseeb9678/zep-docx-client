import { Suspense } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";
import { LoadingState } from "@/components/shared/loading-state";
import { VerifyEmailForm } from "@/features/auth/auth-forms";

export default function VerifyEmailPage() {
  return (
    <AuthShell mode="recovery">
      <Suspense fallback={<LoadingState label="Loading email verification" />}>
        <VerifyEmailForm />
      </Suspense>
    </AuthShell>
  );
}
