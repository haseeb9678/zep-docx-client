"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { refreshAccessToken, GraphQLRequestError } from "@/lib/graphql-client";
import { useAuthStore } from "@/stores/auth-store";

export function AuthBootstrap() {
  const pathname = usePathname();
  const restricted = pathname.startsWith("/sign/") || pathname === "/completed";
  const requiresSession =
    ["/", "/developers", "/accessibility"].includes(pathname) ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/verify-email" ||
    ["/dashboard", "/documents", "/envelopes", "/templates", "/contacts", "/settings"]
      .some((basePath) => pathname === basePath || pathname.startsWith(`${basePath}/`));
  const status = useAuthStore((state) => state.status);
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const finishInitialization = useAuthStore((state) => state.finishInitialization);

  useEffect(() => {
    if (!requiresSession || restricted || status !== "initializing") return;
    let active = true;

    refreshAccessToken()
      .then((payload) => {
        if (active) setAccessToken(payload.accessToken);
      })
      .catch((error: unknown) => {
        if (!active) return;
        finishInitialization();
        if (!(error instanceof GraphQLRequestError && error.isAuthenticationError)) {
          console.error("Could not restore the authentication session.");
        }
      });

    return () => {
      active = false;
    };
  }, [finishInitialization, requiresSession, restricted, setAccessToken, status]);

  return null;
}
