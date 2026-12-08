"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/loading-state";
import { useAuthStore } from "@/stores/auth-store";

export function ProtectedGate({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [pathname, router, status]);

  if (status !== "authenticated") {
    return <LoadingState label={status === "initializing" ? "Restoring your session" : "Taking you to sign in"} />;
  }

  return children;
}
