import { Suspense } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";
import { LoadingState } from "@/components/shared/loading-state";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <AuthShell mode="recovery">
      <Suspense fallback={<LoadingState label="Loading password recovery" />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
