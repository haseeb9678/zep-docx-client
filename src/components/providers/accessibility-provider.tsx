"use client";

import { MotionConfig, useReducedMotion } from "framer-motion";
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

const storageKey = "zep-docx-accessibility";
const defaults = { textSize: 0, highContrast: false, reduceMotion: false, textSpacing: false, links: false, focus: false };
type Preferences = typeof defaults;
type Context = { preferences: Preferences; update: (value: Partial<Preferences>) => void; reset: () => void };
const AccessibilityContext = createContext<Context | null>(null);
const eventName = storageKey + "-change";
let fallback = "";

function snapshot() {
  try { return localStorage.getItem(storageKey) ?? fallback; }
  catch { return fallback; }
}

function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener("storage", listener);
  };
}

function read(raw: string): Preferences {
  try {
    const saved = JSON.parse(raw) as Partial<Preferences>;
    return {
      textSize: [0, 1, 2].includes(saved.textSize ?? 0) ? saved.textSize ?? 0 : 0,
      highContrast: saved.highContrast === true, reduceMotion: saved.reduceMotion === true,
      textSpacing: saved.textSpacing === true, links: saved.links === true, focus: saved.focus === true,
    };
  } catch { return defaults; }
}

function save(value: Preferences) {
  fallback = JSON.stringify(value);
  try { localStorage.setItem(storageKey, fallback); } catch {}
  window.dispatchEvent(new Event(eventName));
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const preferences = read(raw);

  useEffect(() => {
    const value = read(raw);
    const root = document.documentElement;
    root.dataset.textSize = ["normal", "large", "largest"][value.textSize];
    root.dataset.highContrast = String(value.highContrast);
    root.dataset.reduceMotion = String(value.reduceMotion);
    root.dataset.textSpacing = String(value.textSpacing);
    root.dataset.highlightLinks = String(value.links);
    root.dataset.enhancedFocus = String(value.focus);
  }, [raw]);

  return <AccessibilityContext.Provider value={{
    preferences, update: (patch) => save({ ...read(snapshot()), ...patch }), reset: () => save(defaults),
  }}>
    <MotionConfig reducedMotion={preferences.reduceMotion ? "always" : "user"}>{children}</MotionConfig>
  </AccessibilityContext.Provider>;
}

export function useAccessibilityPreferences() {
  const value = useContext(AccessibilityContext);
  if (!value) throw new Error("AccessibilityProvider is required.");
  return value;
}

export function useReducedMotionPreference() {
  const { preferences } = useAccessibilityPreferences();
  const systemPrefersReducedMotion = useReducedMotion();
  return preferences.reduceMotion || systemPrefersReducedMotion;
}

