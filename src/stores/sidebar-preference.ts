const listeners = new Set<() => void>();
const STORAGE_KEY = "zep-sidebar-collapsed";
let collapsedPreference = false;

function getSnapshot() {
  if (typeof window === "undefined") return collapsedPreference;
  try {
    collapsedPreference = window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    // Keep the in-memory preference when browser storage is unavailable.
  }
  return collapsedPreference;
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
  collapsedPreference = collapsed;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(collapsed));
  } catch {
    // The preference still applies for this session without persistent storage.
  }
  listeners.forEach((listener) => listener());
}
