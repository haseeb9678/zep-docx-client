import { create } from "zustand";

export type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

interface AuthState {
  accessToken: string | null;
  status: AuthStatus;
  setAccessToken: (accessToken: string) => void;
  finishInitialization: () => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  status: "initializing",
  setAccessToken: (accessToken) => set({ accessToken, status: "authenticated" }),
  finishInitialization: () => set({ status: "unauthenticated" }),
  clearAuth: () => set({ accessToken: null, status: "unauthenticated" }),
}));
