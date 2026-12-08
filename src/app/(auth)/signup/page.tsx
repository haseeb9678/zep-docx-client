"use client";

import { GuestGate } from "@/components/layouts/guest-gate";
import { SignupForm } from "@/features/auth/auth-forms";

export default function SignupPage() {
  return (
    <GuestGate>
      <SignupForm />
    </GuestGate>
  );
}
