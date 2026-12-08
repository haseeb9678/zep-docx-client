"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthShell } from "@/components/layouts/auth-shell";

export function AuthRouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const mode = pathname === "/signup"
    ? "signup"
    : pathname === "/login"
      ? "login"
      : "recovery";

  return <AuthShell mode={mode} transitionKey={pathname}>{children}</AuthShell>;
}
