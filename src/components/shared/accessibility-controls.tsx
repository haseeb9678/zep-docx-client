"use client";

import { Eye, RotateCcw, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccessibilityPreferences } from "@/components/providers/accessibility-provider";

const textSizes = [
  { value: "normal", label: "Standard" },
  { value: "large", label: "Large" },
  { value: "largest", label: "Largest" },
] as const;

export function AccessibilityControls() {
  const {
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    reduceMotion,
    setReduceMotion,
  } = useAccessibilityPreferences();

  const reset = () => {
    setTextSize("normal");
    setHighContrast(false);
    setReduceMotion(false);
  };

  return (
    <details className="accessibility-menu relative">
      <summary
        aria-label="Accessibility preferences"
        title="Accessibility preferences"
        className="inline-flex h-9 cursor-pointer list-none items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Eye size={18} aria-hidden="true" />
        <span className="hidden sm:inline">Accessibility</span>
      </summary>
      <section
        aria-label="Accessibility preferences"
        className="fixed right-4 top-20 z-[80] max-h-[calc(100vh-6rem)] w-[min(90vw,22rem)] overflow-y-auto rounded-2xl border bg-popover p-5 text-popover-foreground shadow-2xl shadow-slate-900/10"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary">
            <Eye size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold">Accessibility</h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Adjust text size, contrast, and motion.
            </p>
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <Type size={16} aria-hidden="true" /> Text size
          </legend>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Text size">
            {textSizes.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={textSize === option.value ? "default" : "outline"}
                aria-pressed={textSize === option.value}
                onClick={() => setTextSize(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 space-y-4 border-t pt-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              checked={highContrast}
              onChange={(event) => setHighContrast(event.target.checked)}
            />
            <span>
              <span className="block font-semibold">Higher contrast</span>
              <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                Strengthen text and control boundaries.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              checked={reduceMotion}
              onChange={(event) => setReduceMotion(event.target.checked)}
            />
            <span>
              <span className="block font-semibold">Reduce motion</span>
              <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                Minimize interface animations and transitions.
              </span>
            </span>
          </label>
        </div>

        <Button type="button" className="mt-5 w-full" variant="ghost" onClick={reset}>
          <RotateCcw size={15} aria-hidden="true" /> Reset preferences
        </Button>
      </section>
    </details>
  );
}
