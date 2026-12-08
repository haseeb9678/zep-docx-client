import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { VerifyEmailForm } from "@/features/auth/auth-forms";

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading email verification" />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
