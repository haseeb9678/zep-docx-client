"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  LoaderCircle,
  MailCheck,
  MailWarning,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SectionTitle } from "../settings-section";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FormSkeleton } from "@/components/shared/skeleton";
import { AuthOtpStep, AuthRateLimitNotice, useAccountCode } from "@/features/auth/auth-forms";
import { authService } from "@/features/auth/auth-service";
import {
  profileSchema,
  type ProfileFormValues,
} from "@/features/auth/schemas";
import { useCurrentUser, userQueryKeys } from "@/features/users/user-hooks";
import { userService } from "@/features/users/user-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";

export default function ProfileSettings() {
  const queryClient = useQueryClient();
  const userQuery = useCurrentUser();
  const user = userQuery.data;
  const [verificationDialogOpen, setVerificationDialogOpen] = useState(false);
  const verificationFlow = useAccountCode(authService.requestEmailVerificationCode);
  const requestWaitSeconds = verificationFlow.remainingFor(user?.email ?? "");
  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: "", lastName: "", avatarUrl: "" },
  });
  useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName,
        lastName: user.lastName ?? "",
        avatarUrl: user.avatarUrl ?? "",
      });
    }
  }, [profileForm, user]);

  const profileMutation = useMutation({
    mutationFn: userService.updateMyProfile,
    onSuccess: async (profile) => {
      queryClient.setQueryData(userQueryKeys.profile, profile);
      toast.success("Profile updated.");
    },
    onError: showErrorToast,
  });
  const saveProfile = profileForm.handleSubmit((values) => profileMutation.mutateAsync({
    firstName: values.firstName,
    lastName: values.lastName.trim() || null,
    avatarUrl: values.avatarUrl.trim() || null,
  }));
  const verifyEmail = async (code: string) => {
    const challenge = verificationFlow.challenge;
    if (!challenge) return;
    await authService.verifyEmailCode(challenge.challengeId, code);
    await queryClient.invalidateQueries({ queryKey: userQueryKeys.profile });
    verificationFlow.clear();
    setVerificationDialogOpen(false);
    toast.success("Email verified.");
  };
  return (
    <Card>
      <CardHeader>
        <SectionTitle icon={UserRound} title="Profile" description="Update the details associated with your account." />
      </CardHeader>
      <CardContent>
        {user && !user.emailVerifiedAt && (
          <section role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/25 bg-warning/5 p-4">
            <div className="flex items-start gap-3">
              <MailWarning size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">Email not verified</p>
                <p className="mt-1 text-sm text-muted-foreground">Verify {user.email} to unlock your workspace.</p>
              </div>
            </div>
            <Button type="button" size="sm" onClick={() => setVerificationDialogOpen(true)}>Verify now</Button>
          </section>
        )}
        {userQuery.isLoading ? (
          <FormSkeleton />
        ) : userQuery.isError ? (
          <p role="alert" className="text-sm text-destructive">Could not load your profile. {getErrorMessage(userQuery.error)}</p>
        ) : (
          <form className="space-y-4" onSubmit={saveProfile} noValidate>
            <FormField id="profile-email" label="Email address" type="email" value={user?.email ?? ""} readOnly disabled />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="profile-first-name"
                label="First name"
                required
                autoComplete="given-name"
                error={profileForm.formState.errors.firstName?.message}
                {...profileForm.register("firstName")}
              />
              <FormField
                id="profile-last-name"
                label="Last name"
                autoComplete="family-name"
                error={profileForm.formState.errors.lastName?.message}
                {...profileForm.register("lastName")}
              />
            </div>
            <FormField
              id="profile-avatar-url"
              label="Avatar URL"
              type="url"
              placeholder="https://example.com/avatar.png"
              error={profileForm.formState.errors.avatarUrl?.message}
              {...profileForm.register("avatarUrl")}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {user?.emailVerifiedAt
                ? <Badge tone="success"><Check size={12} /> Email verified</Badge>
                : null}
              <Button type="submit" size="sm" disabled={profileMutation.isPending || userQuery.isLoading}>
                {profileMutation.isPending ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
      <Dialog open={verificationDialogOpen} onOpenChange={setVerificationDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogTitle className="sr-only">Verify your email</DialogTitle>
          {verificationFlow.challenge ? (
            <AuthOtpStep
              mode="email"
              inWorkspace
              challenge={verificationFlow.challenge}
              resending={verificationFlow.pending}
              resendWaitSeconds={verificationFlow.remaining}
              resendRateLimited={verificationFlow.rateLimited}
              resendError={verificationFlow.error}
              onResend={() => {
                const challenge = verificationFlow.challenge;
                if (challenge) void verificationFlow.send(challenge.email);
              }}
              onStartOver={verificationFlow.clear}
              onVerify={verifyEmail}
            />
          ) : (
            <div>
              <div className="mb-5 space-y-1.5 pr-8">
                <h2 className="text-lg font-semibold">Verify your email address</h2>
                <DialogDescription>A one-time code will be sent to {user?.email}.</DialogDescription>
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={!user || verificationFlow.pending || requestWaitSeconds > 0}
                onClick={() => user && void verificationFlow.send(user.email)}
              >
                {verificationFlow.pending ? <LoaderCircle size={16} className="animate-spin" /> : <MailCheck size={16} />}
                {verificationFlow.pending ? "Sending OTP…" : requestWaitSeconds > 0 ? `Wait ${requestWaitSeconds}s` : "Send OTP"}
              </Button>
              {verificationFlow.error && <p role="alert" className="mt-3 text-sm text-destructive">{verificationFlow.error}</p>}
              {(verificationFlow.rateLimited || requestWaitSeconds > 0) && <AuthRateLimitNotice seconds={requestWaitSeconds} />}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
