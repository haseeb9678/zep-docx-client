"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { Suspense, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { createQueryClient } from "@/lib/query-client";
import { AuthBootstrap } from "@/components/providers/auth-bootstrap";
import { AccessibilityProvider } from "@/components/providers/accessibility-provider";
import { ConnectivityProvider } from "@/components/providers/connectivity-provider";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <AccessibilityProvider>
          <ConnectivityProvider>
            <a className="skip-link" href="#main-content">Skip to main content</a>
            <Suspense fallback={null}><AuthBootstrap /></Suspense>
            {children}
            <Suspense fallback={null}><AccessibilityControls /></Suspense>
            <Toaster
              position="top-right"
              offset={{ top: 20, right: 20 }}
              mobileOffset={{ top: 12, right: 12, left: 12 }}
              closeButton
              icons={{
                success: <CircleCheck size={19} />,
                error: <CircleAlert size={19} />,
                warning: <TriangleAlert size={19} />,
                info: <Info size={19} />,
                loading: <LoaderCircle size={19} className="animate-spin motion-reduce:animate-none" />,
              }}
              toastOptions={{ classNames: {
                toast: "app-toast",
                title: "app-toast-title",
                description: "app-toast-description",
                icon: "app-toast-icon",
                closeButton: "app-toast-close",
              } }}
            />
          </ConnectivityProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
