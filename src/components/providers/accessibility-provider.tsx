"use client";

import { MotionConfig, useReducedMotion } from "framer-motion";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type TextSize = "normal" | "large" | "largest";

interface AccessibilityPreferences {
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  reduceMotion: boolean;
  setReduceMotion: (enabled: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilityPreferences | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [textSize, setTextSize] = useState<TextSize>("normal");
  const [highContrast, setHighContrast] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textSize = textSize;
    root.dataset.highContrast = highContrast ? "true" : "false";
    root.dataset.reduceMotion = reduceMotion ? "true" : "false";
  }, [highContrast, reduceMotion, textSize]);

  const preferences = {
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    reduceMotion,
    setReduceMotion,
  };

  return (
    <AccessibilityContext.Provider value={preferences}>
      <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
        {children}
      </MotionConfig>
    </AccessibilityContext.Provider>
  );
}

export function useAccessibilityPreferences() {
  const preferences = useContext(AccessibilityContext);
  if (!preferences) {
    throw new Error("Accessibility controls must be used within AccessibilityProvider.");
  }
  return preferences;
}

export function useReducedMotionPreference() {
  const { reduceMotion } = useAccessibilityPreferences();
  const systemPrefersReducedMotion = useReducedMotion();
  return reduceMotion || systemPrefersReducedMotion;
}
