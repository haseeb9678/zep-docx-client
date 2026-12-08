"use client";

import { AuthShell } from "@/components/layouts/auth-shell";
import { GuestGate } from "@/components/layouts/guest-gate";
import { SignupForm } from "@/features/auth/auth-forms";

export default function SignupPage() {
  return (
    <GuestGate>
      <AuthShell mode="signup">
        <SignupForm />
      </AuthShell>
    </GuestGate>
  );
}
