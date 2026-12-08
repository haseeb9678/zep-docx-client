"use client";

import axios from "axios";
import { useEffect, type ReactNode } from "react";
import { clientEnv } from "@/lib/env";
import { useConnectivityStore } from "@/stores/connectivity-store";

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const setBrowserOnline = useConnectivityStore((state) => state.setBrowserOnline);
  const setBackendReachable = useConnectivityStore((state) => state.setBackendReachable);
  const resetBackendReachability = useConnectivityStore((state) => state.resetBackendReachability);

  useEffect(() => {
    let active = true;
    let timeout: ReturnType<typeof setTimeout>;
    let failures = 0;
    const controller = new AbortController();

    const check = async () => {
      if (!navigator.onLine) {
        setBrowserOnline(false);
        resetBackendReachability();
        return;
      }

      setBrowserOnline(true);
      try {
        await axios.get(`${clientEnv.apiUrl}/health`, {
          timeout: 5000,
          withCredentials: false,
          signal: controller.signal,
        });
        failures = 0;
        if (active) setBackendReachable(true);
      } catch {
        failures = Math.min(failures + 1, 5);
        if (active) setBackendReachable(false);
      } finally {
        if (active) {
          const nextDelay = failures === 0
            ? 60_000
            : Math.min(5_000 * 2 ** (failures - 1), 60_000);
          timeout = setTimeout(() => void check(), nextDelay);
        }
      }
    };

    const handleOnline = () => {
      setBrowserOnline(true);
      resetBackendReachability();
      clearTimeout(timeout);
      void check();
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      resetBackendReachability();
      clearTimeout(timeout);
    };

    setBrowserOnline(navigator.onLine);
    void check();
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [resetBackendReachability, setBackendReachable, setBrowserOnline]);

  return children;
}
