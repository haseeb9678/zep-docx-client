"use client";

import { useQuery } from "@tanstack/react-query";
import { userService } from "@/features/users/user-service";
import { useAuthStore } from "@/stores/auth-store";

export const userQueryKeys = {
  profile: ["user", "profile"] as const,
};

export function useCurrentUser() {
  const authenticated = useAuthStore((state) => state.status === "authenticated");
  return useQuery({
    queryKey: userQueryKeys.profile,
    queryFn: userService.getMyProfile,
    enabled: authenticated,
  });
}
