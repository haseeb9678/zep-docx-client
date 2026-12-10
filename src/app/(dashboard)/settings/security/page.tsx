"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { SectionTitle } from "../settings-section";
import { AuthSteps } from "@/components/shared/auth-steps";
import { PasswordField } from "@/components/shared/password-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { authService } from "@/features/auth/auth-service";
import { AuthOtpStep, AuthRateLimitNotice, PasswordUpdated, useAccountCode } from "@/features/auth/auth-forms";
import {
  changePasswordSchema,
  NEW_PASSWORD_HINT,
  type ChangePasswordFormValues,
} from "@/features/auth/schemas";
import { useCurrentUser } from "@/features/users/user-hooks";
import { formatRetryWait } from "@/lib/retry-after";

export default function SecuritySettings() {
  const [complete, setComplete] = useState(false);
  const profile = useCurrentUser();
  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const flow = useAccountCode(() => authService.requestPasswordChangeCode(passwordForm.getValues("currentPassword")));
  const challenge = flow.challenge;
  const email = profile.data?.email;
  const requestWaitSeconds = email ? flow.remainingFor(email) : 0;
  const currentStep = complete ? 2 : challenge ? 1 : 0;
  const requestCode = passwordForm.handleSubmit(() => email ? flow.send(email) : undefined);

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <SectionTitle icon={KeyRound} title="Change password" description="Confirm your password details, then verify the code sent to your account email." />
      </CardHeader>
      <CardContent>
        <AuthSteps labels={["Password details", "Email code"]} current={currentStep} />
        <div key={currentStep} className="surface-enter">
        {complete ? <PasswordUpdated headingLevel="h2" /> : challenge ? (
          <AuthOtpStep key={challenge.challengeId} mode="change" inWorkspace challenge={challenge} resending={flow.pending}
            resendWaitSeconds={flow.remaining} resendRateLimited={flow.rateLimited}
            onResend={() => void flow.send(challenge.email)} onStartOver={flow.clear}
            onVerify={async (code) => {
              await authService.changePassword({ ...passwordForm.getValues(), challengeId: challenge.challengeId, code });
              passwordForm.reset();
              flow.clear();
              setComplete(true);
            }} />
        ) : <form className="space-y-4" onSubmit={requestCode} noValidate>
          <PasswordField
            id="current-password"
            label="Current password"
            required
            autoComplete="current-password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register("currentPassword")}
          />
          <Link href="/settings/security/recover" className="inline-flex text-sm font-medium text-primary hover:underline">Forgot your current password?</Link>
          <PasswordField
            id="new-password"
            label="New password"
            required
            autoComplete="new-password"
            hint={NEW_PASSWORD_HINT}
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register("newPassword")}
          />
          <PasswordField
            id="confirm-new-password"
            label="Confirm new password"
            required
            autoComplete="new-password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register("confirmPassword")}
          />
          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={flow.pending || passwordForm.formState.isSubmitting || !email || requestWaitSeconds > 0}>
              {flow.pending ? "Requesting code…" : requestWaitSeconds > 0 ? `Request in ${formatRetryWait(requestWaitSeconds)}` : "Send verification code"}
            </Button>
          </div>
          {flow.rateLimited && <AuthRateLimitNotice seconds={requestWaitSeconds} />}
          {profile.isError && <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-destructive">Could not load your account email.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void profile.refetch()}>Try again</Button>
          </div>}
        </form>}
        </div>
        {flow.error && <p role="alert" className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm text-destructive">{flow.error}</p>}
      </CardContent>
    </Card>
  );
}
