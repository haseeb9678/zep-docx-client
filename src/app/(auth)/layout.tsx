import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthRouteTransition } from "@/components/layouts/auth-route-transition";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthRouteTransition>{children}</AuthRouteTransition>;
}
