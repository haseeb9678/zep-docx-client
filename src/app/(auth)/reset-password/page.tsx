import { Suspense } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";
import { LoadingState } from "@/components/shared/loading-state";
import { ResetPasswordForm } from "@/features/auth/auth-forms";

export default function ResetPasswordPage() {
  return (
    <AuthShell mode="recovery">
      <Suspense fallback={<LoadingState label="Loading password reset" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
