"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/loading-state";
import { useAuthStore } from "@/stores/auth-store";

export function GuestGate({ children, redirectTo = "/dashboard" }: { children: ReactNode; redirectTo?: string }) {
  const status = useAuthStore((state) => state.status);
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") router.replace(redirectTo);
  }, [redirectTo, router, status]);

  if (status !== "unauthenticated") {
    return <LoadingState label={status === "initializing" ? "Checking your session" : "Opening your workspace"} />;
  }

  return children;
}
