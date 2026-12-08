import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { ResetPasswordForm } from "@/features/auth/auth-forms";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading password reset" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
