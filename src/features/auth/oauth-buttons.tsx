"use client";

import { Button } from "@/components/ui/button";
import { clientEnv } from "@/lib/env";

const apiBaseUrl = clientEnv.apiUrl.replace(/\/+$/, "");

function GoogleMark() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className="size-4 shrink-0">
      <path fill="#4285F4" d="M43.611 20.083H42V20H24v8h11.303C33.652 32.655 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
      <path fill="#34A853" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
      <path fill="#FBBC05" d="M12.721 27.543A12.03 12.03 0 0 1 12 24c0-1.23.184-2.416.52-3.543l-6.57-4.819A19.93 19.93 0 0 0 4 24c0 3.235.776 6.29 2.148 8.982l6.573-5.439z" />
      <path fill="#EA4335" d="M24 44c5.166 0 9.86-1.981 13.409-5.205l-7.3-5.66C28.089 34.743 26.11 35.5 24 35.5c-5.198 0-9.61-3.33-11.279-7.957l-6.54 5.038C9.958 39.556 16.379 44 24 44z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-4 shrink-0 fill-current">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.41 7.86 10.93.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.67 1.24 3.32.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.06 0 0 .96-.31 3.14 1.18a10.9 10.9 0 0 1 5.72 0c2.18-1.49 3.14-1.18 3.14-1.18.62 1.59.23 2.77.11 3.06.74.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.4-5.26 5.69.41.36.77 1.05.77 2.12v3.14c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

export function OAuthButtons() {
  return (
    <div className="mb-4">
      <div className="grid grid-cols-2 gap-3">
        <Button className="h-10" variant="outline" asChild>
          <a href={`${apiBaseUrl}/auth/google`}><GoogleMark /> Google</a>
        </Button>
        <Button className="h-10" variant="outline" asChild>
          <a href={`${apiBaseUrl}/auth/github`}><GitHubMark /> GitHub</a>
        </Button>
      </div>
      <div className="relative mt-4 flex items-center justify-center">
        <span className="h-px flex-1 bg-border" />
        <span className="px-3 text-xs font-medium text-muted-foreground">or use your email</span>
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
