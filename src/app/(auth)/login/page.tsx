"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GuestGate } from "@/components/layouts/guest-gate";
import { LoadingState } from "@/components/shared/loading-state";
import { LoginForm } from "@/features/auth/auth-forms";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading sign in" />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const next = useSearchParams().get("next");
  const redirectTo = next && /^\/(?![\/\\])/.test(next) && !/[\t\n\r\\]/.test(next) ? next : "/dashboard";
  return <GuestGate redirectTo={redirectTo}><LoginForm /></GuestGate>;
}
