"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  Check,
  MailCheck,
  UserRound,
} from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { SectionTitle } from "../settings-section";
import { FormField } from "@/components/shared/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FormSkeleton } from "@/components/shared/skeleton";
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
  return (
    <Card>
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
                  <Button size="sm" variant="outline" asChild><Link href="/verify-email"><MailCheck size={14} /> Verify email</Link></Button>
                )}
              <Button type="submit" size="sm" disabled={profileMutation.isPending || userQuery.isLoading}>
                {profileMutation.isPending ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
