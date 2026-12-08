"use client";

import { Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clientEnv } from "@/lib/env";

const apiBaseUrl = clientEnv.apiUrl.replace(/\/+$/, "");

export function OAuthButtons() {
  return (
    <div className="mt-6">
      <div className="relative flex items-center justify-center">
        <span className="h-px flex-1 bg-border" />
        <span className="px-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Or continue with</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="outline" asChild>
          <a href={`${apiBaseUrl}/auth/google`}>Google</a>
        </Button>
        <Button variant="outline" asChild>
          <a href={`${apiBaseUrl}/auth/github`}><Code2 size={15} /> GitHub</a>
        </Button>
      </div>
      <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">
        Social sign-in requires OAuth credentials configured on the server.
      </p>
    </div>
  );
}
