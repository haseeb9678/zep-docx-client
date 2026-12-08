"use client";

import { Accessibility, Minus, Plus, RotateCcw } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAccessibilityPreferences } from "@/components/providers/accessibility-provider";

const switches = [
  ["highContrast", "Higher contrast"], ["reduceMotion", "Reduce motion"],
  ["textSpacing", "Increase text spacing"], ["links", "Highlight links"], ["focus", "Enhance focus indicators"],
] as const;

export function AccessibilityControls() {
  const { preferences, update, reset } = useAccessibilityPreferences();
  const { theme, setTheme } = useTheme();
  const path = usePathname();
  const signing = path.startsWith("/sign/") || path.endsWith("/prepare");
  return <Dialog>
    <DialogTrigger asChild>
      <Button size="icon" aria-label="Accessibility preferences" title="Accessibility preferences"
        className={`accessibility-fab gradient-action ${signing ? "accessibility-fab-workflow" : ""}`}>
        <Accessibility aria-hidden="true" size={23} />
      </Button>
    </DialogTrigger>
    <DialogContent className="accessibility-sheet">
      <DialogTitle className="text-lg font-semibold">Accessibility preferences</DialogTitle>
      <DialogDescription className="text-sm text-muted-foreground">Adjust how Zep docx looks and behaves on this device.</DialogDescription>
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Text size</legend>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Decrease text size" disabled={preferences.textSize === 0} onClick={() => update({ textSize: preferences.textSize - 1 })}><Minus size={16} /></Button>
            <span className="min-w-14 text-center text-sm tabular-nums" aria-live="polite">{[100, 112.5, 125][preferences.textSize]}%</span>
            <Button variant="outline" size="icon" aria-label="Increase text size" disabled={preferences.textSize === 2} onClick={() => update({ textSize: preferences.textSize + 1 })}><Plus size={16} /></Button>
            <Button variant="ghost" size="sm" onClick={() => update({ textSize: 0 })}>Reset size</Button>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Theme</legend>
          <div className="flex flex-wrap gap-2">{["light", "dark", "system"].map((option) => (
            <Button key={option} size="sm" type="button" variant={theme === option ? "default" : "outline"} className="capitalize" aria-pressed={theme === option} onClick={() => setTheme(option)}>{option}</Button>
          ))}</div>
        </fieldset>
        <div className="divide-y rounded-xl border">{switches.map(([key, label]) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-sm">
            {label}<input className="size-4 shrink-0 accent-primary" type="checkbox" checked={preferences[key]} onChange={(event) => update({ [key]: event.target.checked })} />
          </label>
        ))}</div>
        <Button type="button" variant="ghost" onClick={() => { reset(); setTheme("system"); }}><RotateCcw size={15} /> Reset all preferences</Button>
      </div>
    </DialogContent>
  </Dialog>;
}

