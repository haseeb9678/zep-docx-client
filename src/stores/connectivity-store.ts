import { create } from "zustand";

interface ConnectivityState {
  browserOnline: boolean;
  backendReachable: boolean | null;
  setBrowserOnline: (online: boolean) => void;
  setBackendReachable: (reachable: boolean) => void;
  resetBackendReachability: () => void;
}

export class OfflineMutationError extends Error {
  constructor() {
    super("This action requires an active connection. Your unsaved changes are preserved.");
    this.name = "OfflineMutationError";
  }
}

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  browserOnline: true,
  backendReachable: null,
  setBrowserOnline: (browserOnline) => set({ browserOnline }),
  setBackendReachable: (backendReachable) => set({ backendReachable }),
  resetBackendReachability: () => set({ backendReachable: null }),
}));

export function assertMutationAllowed(): void {
  const { browserOnline, backendReachable } = useConnectivityStore.getState();
  if (!browserOnline || backendReachable === false) {
    throw new OfflineMutationError();
  }
}
