"use client";

import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";
import { RequiredMark } from "@/components/shared/required-mark";
import { Label } from "@/components/ui/label";

export function FormField({
  id,
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}{(props.required || props["aria-required"] === true) && <RequiredMark />}</Label>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />
      {error && <p id={`${id}-error`} className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
