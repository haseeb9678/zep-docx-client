import assert from "node:assert/strict";
import test from "node:test";
import {
  setSidebarCollapsed,
  subscribeSidebarPreference,
  useSidebarCollapsed,
} from "../src/stores/sidebar-preference.ts";

test("persists sidebar state and falls back to in-memory state when storage is unavailable", (t) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const values = new Map();
  const listeners = new Set();
  let storageAvailable = true;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem(key) {
          if (!storageAvailable) throw new Error("Storage is unavailable");
          return values.get(key) ?? null;
        },
        setItem(key, value) {
          if (!storageAvailable) throw new Error("Storage is unavailable");
          values.set(key, value);
        },
      },
      addEventListener(_type, listener) {
        listeners.add(listener);
      },
      removeEventListener(_type, listener) {
        listeners.delete(listener);
      },
    },
  });
  const getCollapsed = useSidebarCollapsed();
  assert.equal(getCollapsed(), false);
  values.set("zep-sidebar-collapsed", "true");
  assert.equal(getCollapsed(), true);

  let notifications = 0;
  const unsubscribe = subscribeSidebarPreference(() => notifications++);
  t.after(() => {
    unsubscribe();
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else delete globalThis.window;
  });
  setSidebarCollapsed(false);
  assert.equal(values.get("zep-sidebar-collapsed"), "false");
  assert.equal(getCollapsed(), false);
  assert.equal(notifications, 1);

  storageAvailable = false;
  setSidebarCollapsed(true);
  assert.equal(getCollapsed(), true);
  assert.equal(notifications, 2);
});
