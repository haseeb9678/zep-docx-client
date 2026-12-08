"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  AlertCircle,
  Check,
  KeyRound,
  Link2,
  MailCheck,
  MonitorSmartphone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { FormField } from "@/components/shared/form-field";
import { PageHeading } from "@/components/shared/page-heading";
import { PasswordField } from "@/components/shared/password-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormSkeleton, SkeletonList } from "@/components/shared/skeleton";
import { authService } from "@/features/auth/auth-service";
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordFormValues,
  type ProfileFormValues,
} from "@/features/auth/schemas";
import { useCurrentUser, userQueryKeys } from "@/features/users/user-hooks";
import { userService } from "@/features/users/user-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import type { AuthIdentity, AuthSession } from "@/types/api";

const sessionQueryKey = ["auth", "sessions"] as const;
const identityQueryKey = ["auth", "identities"] as const;

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : format(date, "PPp");
}

function SectionTitle({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof UserRound;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-primary">
        <Icon size={17} />
      </span>
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function SessionRow({
  session,
  onRevoke,
  pending,
}: {
  session: AuthSession;
  onRevoke: (id: string) => void;
  pending: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
          <MonitorSmartphone size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{session.userAgent || "Unknown device"}</p>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {session.ipAddress || "IP address unavailable"} · Started {formatDate(session.createdAt)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Expires {formatDate(session.expiresAt)}</p>
        </div>
      </div>
      {confirming ? (
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-sm text-muted-foreground">End this session?</span>
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => onRevoke(session.id)}
          >
            Revoke
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(true)}>
          Revoke
        </Button>
      )}
    </div>
  );
}

function IdentityRow({
  identity,
  onUnlink,
  pending,
}: {
  identity: AuthIdentity;
  onUnlink: (provider: string) => void;
  pending: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const providerName = identity.provider.charAt(0).toUpperCase() + identity.provider.slice(1);

  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Link2 size={17} />
        </span>
        <div>
          <p className="text-sm font-medium">{providerName}</p>
          <p className="mt-1 text-sm text-muted-foreground">Linked {formatDate(identity.createdAt)}</p>
        </div>
      </div>
      {confirming ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Unlink {providerName}?</span>
          <Button size="sm" variant="destructive" disabled={pending} onClick={() => onUnlink(identity.provider)}>
            Unlink
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      ) : (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => setConfirming(true)}>
          Unlink
        </Button>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const userQuery = useCurrentUser();
  const user = userQuery.data;
  const [verificationPending, setVerificationPending] = useState(false);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: "", lastName: "", avatarUrl: "" },
  });
  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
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
  const passwordMutation = useMutation({
    mutationFn: authService.changePassword,
    onSuccess: () => {
      passwordForm.reset();
      toast.success("Password changed.");
    },
    onError: showErrorToast,
  });
  const sessionsQuery = useQuery({
    queryKey: sessionQueryKey,
    queryFn: authService.getSessions,
  });
  const revokeSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const revoked = await authService.revokeSession(sessionId);
      if (!revoked) throw new Error("The server did not revoke the session.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueryKey });
      toast.success("Session revoked.");
    },
    onError: showErrorToast,
  });
  const identitiesQuery = useQuery({
    queryKey: identityQueryKey,
    queryFn: authService.getIdentities,
  });
  const unlinkIdentityMutation = useMutation({
    mutationFn: async (provider: string) => {
      const unlinked = await authService.unlinkIdentity(provider);
      if (!unlinked) throw new Error("The server did not unlink this identity.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: identityQueryKey });
      toast.success("Identity unlinked.");
    },
    onError: showErrorToast,
  });

  const saveProfile = profileForm.handleSubmit((values) => profileMutation.mutateAsync({
    firstName: values.firstName,
    lastName: values.lastName.trim() || null,
    avatarUrl: values.avatarUrl.trim() || null,
  }));
  const changePassword = passwordForm.handleSubmit((values) => passwordMutation.mutateAsync(values));

  const requestVerification = async () => {
    setVerificationPending(true);
    try {
      const sent = await authService.resendVerificationEmail();
      if (!sent) throw new Error("The server did not accept the verification request.");
      toast.success("Verification email requested.");
    } catch (error) {
      showErrorToast(error);
    } finally {
      setVerificationPending(false);
    }
  };

  return (
    <>
      <PageHeading
        title="Account settings"
        description="Manage your profile, sign-in security, and connected identities."
      />

      <nav aria-label="Account settings sections" className="mb-5 flex flex-wrap gap-1 rounded-lg border bg-card p-1.5">
        {[["profile", "Profile"], ["security", "Password"], ["sessions", "Sessions"], ["identities", "Sign-in methods"]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{label}</a>
        ))}
      </nav>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card id="profile" className="scroll-mt-20">
          <CardHeader>
            <SectionTitle icon={UserRound} title="Profile" description="Update the details associated with your account." />
          </CardHeader>
          <CardContent>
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
                    : (
                      <Button type="button" size="sm" variant="ghost" disabled={verificationPending} onClick={() => void requestVerification()}>
                        <MailCheck size={14} /> {verificationPending ? "Requesting…" : "Resend verification"}
                      </Button>
                    )}
                  <Button type="submit" size="sm" disabled={profileMutation.isPending || userQuery.isLoading}>
                    {profileMutation.isPending ? "Saving…" : "Save profile"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <Card id="security" className="scroll-mt-20">
          <CardHeader>
            <SectionTitle icon={KeyRound} title="Change password" description="Update the password for your account." />
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={changePassword} noValidate>
              <PasswordField
                id="current-password"
                label="Current password"
                autoComplete="current-password"
                error={passwordForm.formState.errors.currentPassword?.message}
                {...passwordForm.register("currentPassword")}
              />
              <PasswordField
                id="new-password"
                label="New password"
                autoComplete="new-password"
                error={passwordForm.formState.errors.newPassword?.message}
                {...passwordForm.register("newPassword")}
              />
              <PasswordField
                id="confirm-new-password"
                label="Confirm new password"
                autoComplete="new-password"
                error={passwordForm.formState.errors.confirmPassword?.message}
                {...passwordForm.register("confirmPassword")}
              />
              <div className="flex justify-end pt-1">
                <Button type="submit" size="sm" disabled={passwordMutation.isPending}>
                  {passwordMutation.isPending ? "Updating…" : "Update password"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Card id="sessions" className="scroll-mt-20">
          <CardHeader>
            <SectionTitle icon={ShieldCheck} title="Active sessions" description="Review devices and end individual sessions." />
          </CardHeader>
          <CardContent>
            {sessionsQuery.isLoading ? (
              <SkeletonList rows={2} />
            ) : sessionsQuery.isError ? (
              <div role="alert" className="flex gap-2 py-4 text-sm text-destructive">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>Could not load sessions. {getErrorMessage(sessionsQuery.error)}</span>
              </div>
            ) : sessionsQuery.data?.length ? (
              <div className="divide-y">
                {sessionsQuery.data.map((session) => (
                  <SessionRow
                    key={session.id}
                    session={session}
                    pending={revokeSessionMutation.isPending}
                    onRevoke={(id) => revokeSessionMutation.mutate(id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={MonitorSmartphone} title="No active sessions found" description="The server returned no active session records." />
            )}
          </CardContent>
        </Card>

        <Card id="identities" className="scroll-mt-20">
          <CardHeader>
            <SectionTitle icon={Link2} title="Connected identities" description="Manage the providers linked to your account." />
          </CardHeader>
          <CardContent>
            {identitiesQuery.isLoading ? (
              <SkeletonList rows={2} />
            ) : identitiesQuery.isError ? (
              <div role="alert" className="flex gap-2 py-4 text-sm text-destructive">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>Could not load identities. {getErrorMessage(identitiesQuery.error)}</span>
              </div>
            ) : identitiesQuery.data?.length ? (
              <div className="divide-y">
                {identitiesQuery.data.map((identity) => (
                  <IdentityRow
                    key={identity.id}
                    identity={identity}
                    pending={unlinkIdentityMutation.isPending}
                    onUnlink={(provider) => unlinkIdentityMutation.mutate(provider)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={Link2} title="No connected identities" description="There are no external sign-in identities linked to this account." />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
