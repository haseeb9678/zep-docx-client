import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { ForgotPasswordForm } from "@/features/auth/auth-forms";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading password recovery" />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
