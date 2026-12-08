"use client";

import { Suspense } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";
import { GuestGate } from "@/components/layouts/guest-gate";
import { LoadingState } from "@/components/shared/loading-state";
import { LoginForm } from "@/features/auth/auth-forms";

export default function LoginPage() {
  return (
    <GuestGate>
      <AuthShell mode="login">
        <Suspense fallback={<LoadingState label="Loading sign in" />}>
          <LoginForm />
        </Suspense>
      </AuthShell>
    </GuestGate>
  );
}
