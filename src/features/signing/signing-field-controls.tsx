"use client";

import Image from "next/image";
import { memo, useEffect, useRef } from "react";
import { useStore } from "zustand";
import { AlignLeft, CalendarDays, Check, CircleAlert, CircleDot, FileSignature, Hash, ListFilter, LockKeyhole, Mail, SquareCheck, Type, UserRound, type LucideIcon } from "lucide-react";
import { FieldAdornment } from "@/components/ui/field-adornment";
import { Input } from "@/components/ui/input";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import type { SigningField } from "./signing-service";
import type { SigningDraft } from "./signing-draft";
import { canFill, displayedValue, fieldComplete, fieldError, fieldLabel, fieldOptions, isAssigned } from "./signing-values";

const fieldControls: Record<SigningField["type"], {
  kind: "signature" | "checkbox" | "radio" | "select" | "textarea" | "input" | "read-only";
  icon?: LucideIcon;
  inputType?: "text" | "email" | "date";
  inputMode?: "decimal";
  autoComplete?: string;
}> = {
  SIGNATURE: { kind: "signature", icon: FileSignature },
  INITIALS: { kind: "signature", icon: FileSignature },
  TEXT: { kind: "input" },
  TEXTAREA: { kind: "textarea", icon: AlignLeft },
  FULL_NAME: { kind: "input", icon: UserRound, autoComplete: "name" },
  EMAIL: { kind: "input", icon: Mail, inputType: "email", autoComplete: "email" },
  DATE: { kind: "input", inputType: "date", icon: CalendarDays },
  DATE_SIGNED: { kind: "read-only", icon: CalendarDays },
  NUMBER: { kind: "input", icon: Hash, inputMode: "decimal" },
  CHECKBOX: { kind: "checkbox", icon: SquareCheck },
  RADIO: { kind: "radio", icon: CircleDot },
  DROPDOWN: { kind: "select", icon: ListFilter },
  ATTACHMENT: { kind: "read-only" },
};

export const FieldOverlay = memo(function FieldOverlay({ field, draft, selected, focusRequest, onSelect }: {
  field: SigningField;
  draft: SigningDraft;
  selected: boolean;
  focusRequest: number;
  onSelect: (field: SigningField) => void;
}) {
  const value = useStore(draft.store, (state) => state.values[field.fieldId]);
  const target = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!selected || !focusRequest) return;
    const element = target.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.reduceMotion === "true";
    element.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "instant" : "smooth" });
    element.focus({ preventScroll: true });
  }, [selected, focusRequest]);

  const Icon = fieldControls[field.type].icon ?? Type;
  const invalid = canFill(field) && Boolean(fieldError(field, value));
  const label = fieldLabel(field);
  const complete = fieldComplete(field, value);
  const readOnly = !canFill(field);
  const text = displayedValue(field, value);
  const base = `absolute flex min-w-0 items-center gap-1 overflow-hidden rounded border border-l-[3px] px-1.5 text-left text-[11px] font-semibold leading-tight ${
    invalid ? "border-red-600 bg-red-50 text-red-900" : readOnly
      ? "border-slate-500 bg-slate-100/90 text-slate-800" : "border-teal-700 bg-teal-50/95 text-teal-950"
  } ${selected ? "z-10 outline-2 outline-offset-2 outline-teal-700" : ""}`;
  const style = { left: `${field.x * 100}%`, top: `${field.y * 100}%`, width: `${field.width * 100}%`, height: `${field.height * 100}%` };
  const contents = value.signature?.previewUrl ? (
    <Image src={value.signature.previewUrl} alt={field.type === "INITIALS" ? "Adopted initials" : "Adopted signature"} width={200} height={70} className="size-full object-contain" unoptimized />
  ) : (
    <>
      {invalid ? <CircleAlert size={13} className="shrink-0" /> : readOnly ? <LockKeyhole size={12} className="shrink-0" />
        : complete && field.type !== "CHECKBOX" && field.type !== "RADIO" ? <Check size={13} className="shrink-0" /> : <Icon size={13} className="shrink-0" />}
      <span className={`min-w-0 break-words ${field.type === "TEXTAREA" ? "whitespace-pre-wrap" : "truncate"}`}>
        {value.signature?.text || text || (field.type === "DATE_SIGNED" && isAssigned(field) ? "Date signed" : label)}
        {!readOnly && field.required && !complete && <RequiredMark className="text-red-700" />}
      </span>
    </>
  );
  const description = `${label}, ${isAssigned(field) ? "your field" : "another recipient's field"}, ${invalid ? "invalid" : readOnly ? "read only" : complete ? "filled" : field.required ? "required" : "optional"}`;
  return readOnly ? <div className={base} style={style} aria-label={description} title={text || label}>{contents}</div>
    : <button type="button" className={base + " hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-teal-700"} style={style}
        ref={target} data-signing-field={field.fieldId} aria-label={description} aria-pressed={selected} title={text || label}
        onClick={() => onSelect(field)}>{contents}</button>;
});

export function SigningFieldEditor({ field, draft, disabled, radioFields, onSignature, onReuse, canReuse }: {
  field: SigningField;
  draft: SigningDraft;
  disabled: boolean;
  radioFields: SigningField[];
  onSignature: () => void;
  onReuse: () => void;
  canReuse: boolean;
}) {
  const value = useStore(draft.store, (state) => state.values[field.fieldId]);
  const change = (input: string | boolean | null) => draft.change(field, { input });
  const error = fieldError(field, value);
  const id = `input-${field.fieldId}`;
  const stringValue = typeof value.input === "string" ? value.input : "";
  const errorId = `${id}-error`;
  const props = { id, disabled, "aria-required": field.required || undefined, "aria-invalid": Boolean(error), "aria-describedby": error ? errorId : undefined };
  const selectClass = "min-h-11 w-full rounded-lg border bg-background px-3 text-sm";
  const config = field.configuration ?? {};
  const { kind, icon = Type, inputType = "text", inputMode, autoComplete = "off" } = fieldControls[field.type];

  if (kind === "signature") return (
    <div className="space-y-2">
      {value.signature?.previewUrl && <Image src={value.signature.previewUrl} width={200} height={65} alt="Current signature appearance" unoptimized className="max-h-20 rounded-md bg-white object-contain" />}
      <div className="flex flex-wrap gap-2">
        <Button id={id} size="sm" variant="outline" disabled={disabled} onClick={onSignature}>
          <FileSignature size={16} /> {value.signature ? "Change appearance" : field.type === "INITIALS" ? "Add initials" : "Add signature"}
        </Button>
        {canReuse && !value.signature && <Button size="sm" variant="ghost" disabled={disabled} onClick={onReuse}>Use my saved appearance</Button>}
        {value.signature && <Button size="sm" variant="ghost" disabled={disabled} onClick={() => change(null)}>Clear</Button>}
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {kind === "checkbox" ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input {...props} type="checkbox" checked={value.input === true} onChange={(event) => change(event.target.checked)} className="size-5 shrink-0 accent-primary" />
          <SquareCheck aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" /> Check this box
        </label>
      ) : kind === "radio" ? (
        <fieldset role="radiogroup" aria-required={field.required || radioFields.some((option) => option.required) || undefined}
          disabled={disabled} className="space-y-1">
          <legend className="sr-only">{fieldLabel(field)}</legend>
          {(radioFields.length ? radioFields : [field]).map((option) => (
            <RadioOption key={option.fieldId} field={option} draft={draft} name={id} options={radioFields} />
          ))}
          {!radioFields.some((option) => option.required) && <Button type="button" size="sm" variant="ghost" disabled={disabled}
            onClick={() => radioFields.forEach((option) => draft.change(option, { input: null }))}>Clear selection</Button>}
        </fieldset>
      ) : kind === "select" ? (
        <FieldAdornment icon={icon}>
          <select {...props} value={stringValue} onChange={(event) => change(event.target.value || null)} className={selectClass}>
            <option value="">Choose an option</option>
            {fieldOptions(field).map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </FieldAdornment>
      ) : kind === "textarea" ? (
        <FieldAdornment icon={icon} multiline>
          <textarea {...props} autoComplete="off" value={stringValue} placeholder={field.placeholder ?? ""} className="min-h-28 w-full rounded-lg border bg-background p-3 text-sm" onChange={(event) => change(event.target.value)} />
        </FieldAdornment>
      ) : kind === "input" && (
        <Input {...props} icon={icon} value={stringValue} placeholder={field.placeholder ?? ""}
          type={inputType}
          inputMode={inputMode}
          min={field.type === "DATE" && typeof config.minimum === "string" ? config.minimum : undefined}
          max={field.type === "DATE" && typeof config.maximum === "string" ? config.maximum : undefined}
          autoComplete={autoComplete}
          onChange={(event) => change(event.target.value)} />
      )}
      {error && <p id={errorId} className="text-xs text-destructive" role="alert">{error}</p>}
    </div>
  );
}

function RadioOption({ field, draft, name, options }: { field: SigningField; draft: SigningDraft; name: string; options: SigningField[] }) {
  const value = useStore(draft.store, (state) => state.values[field.fieldId]);
  const optionValue = typeof field.configuration?.optionValue === "string" ? field.configuration.optionValue : null;
  return <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm">
    <input type="radio" name={name} checked={optionValue !== null && value.input === optionValue} className="size-4 accent-primary"
      onChange={() => draft.change(field, { input: optionValue }, options)} />
    {field.label || optionValue || "Option"}
  </label>;
}
