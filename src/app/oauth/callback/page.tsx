"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/layouts/auth-shell";
import { useReducedMotionPreference } from "@/components/providers/accessibility-provider";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/loading-state";
import { GraphQLRequestError, refreshAccessToken } from "@/lib/graphql-client";
import { useAuthStore } from "@/stores/auth-store";

function OAuthCallbackContent() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const [message, setMessage] = useState<string | null>(null);
  const reduceMotion = useReducedMotionPreference();
  const displayMessage = status === "success"
    ? message
    : "The identity provider sign-in did not complete.";

  useEffect(() => {
    let active = true;
    if (status !== "success") {
      return () => {
        active = false;
      };
    }

    refreshAccessToken()
      .then((payload) => {
        if (!active) return;
        setAccessToken(payload.accessToken);
        window.location.replace("/dashboard");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(error instanceof GraphQLRequestError
          ? error.message
          : "Your session could not be established. Please sign in again.");
      });

    return () => {
      active = false;
    };
  }, [setAccessToken, status]);

  return (
    <AnimatePresence mode="wait">
      {displayMessage ? (
        <motion.div
          key="error"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="rounded-2xl border bg-card p-6 text-center"
        >
          <ShieldCheck className="mx-auto mb-4 text-warning" size={28} />
          <h1 className="text-xl font-semibold">Sign-in could not be completed</h1>
          <p className="mt-2 text-sm text-muted-foreground">{displayMessage}</p>
          <Button className="mt-5" asChild>
            <Link href="/login">Return to sign in <ArrowRight size={16} /></Link>
          </Button>
        </motion.div>
      ) : (
        <motion.div
          key="loading"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
        >
          <LoadingState label="Completing secure sign-in" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function OAuthCallbackPage() {
  return (
    <AuthShell mode="login">
      <Suspense fallback={<LoadingState label="Completing secure sign-in" />}>
        <OAuthCallbackContent />
      </Suspense>
    </AuthShell>
  );
}
