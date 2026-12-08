const listeners = new Set<() => void>();
const STORAGE_KEY = "zep-sidebar-collapsed";

function getSnapshot() {
  return typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY) === "true";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSidebarCollapsed() {
  return getSnapshot;
}

export function subscribeSidebarPreference(listener: () => void) {
  return subscribe(listener);
}

export function setSidebarCollapsed(collapsed: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, String(collapsed));
  listeners.forEach((listener) => listener());
}
