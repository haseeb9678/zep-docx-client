"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import dynamic from "next/dynamic";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlignLeft,
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  CheckSquare2,
  CircleDot,
  Eye,
  FileCheck2,
  FileSignature,
  ChevronRight,
  Minus,
  Send,
  Hash,
  LoaderCircle,
  Mail,
  MousePointer2,
  Paperclip,
  Plus,
  Save,
  Trash2,
  Type,
  UserRound,
  ListFilter,
  Ruler,
  Tag,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { RequiredMark } from "@/components/shared/required-mark";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton, SkeletonList } from "@/components/shared/skeleton";
import { PreparationPageSkeleton } from "@/components/shared/page-loading-skeletons";
import { CircularProgress } from "@/components/shared/progress-indicators";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TemplateSteps } from "@/features/templates/template-steps";
import { useTemplateReadiness } from "@/features/templates/use-template-readiness";
import { recipientColor } from "@/features/recipients/recipient-color";
import { templatePreparationKey, templatePreparationService, type TemplatePreparation } from "@/features/templates/template-preparation-service";
import { fileService } from "@/features/files/file-service";
import { fieldService, type FieldInput, type FieldOperation } from "@/features/fields/field-service";
import { coalesceFieldOperations, FieldSaveScheduler } from "@/features/fields/field-operation-queue";
import { saveRetryDelay, shouldRetrySave } from "@/lib/save-retry";
import { GraphQLRequestError } from "@/lib/graphql-client";
import { useEnvelopeDetail, envelopeQueryKeys } from "@/features/envelopes/envelope-hooks";
import { finalizationService } from "@/features/finalization/finalization-service";
import { revisionService, type CreatorSigningPreview } from "@/features/revisions/revision-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import { useConnectivityStore } from "@/stores/connectivity-store";
import type { DocumentField, DocumentFieldType, EnvelopeDetail } from "@/types/api";

const PdfPageCanvas = dynamic(
  () => import("@/features/fields/pdf-page-canvas").then((module) => module.PdfPageCanvas),
  { ssr: false, loading: () => <Skeleton className="mx-auto aspect-[8.5/11] w-full max-w-3xl" /> },
);

const fieldTypes: DocumentFieldType[] = [
  "SIGNATURE",
  "INITIALS",
  "TEXT",
  "TEXTAREA",
  "FULL_NAME",
  "EMAIL",
  "DATE_SIGNED",
  "NUMBER",
  "DATE",
  "CHECKBOX",
  "RADIO",
  "DROPDOWN",
  "ATTACHMENT",
];

const automaticTypes = new Set<DocumentFieldType>(["FULL_NAME", "EMAIL", "DATE_SIGNED"]);
const prefillableTypes = new Set<DocumentFieldType>(["TEXT", "TEXTAREA", "DATE", "NUMBER", "CHECKBOX", "DROPDOWN"]);
type EditorField = Omit<DocumentField, "envelopeId" | "documentId">;
type EditorRecipient = Pick<EnvelopeDetail["recipients"][number], "id" | "name" | "role" | "colorIndex">;

const systemFieldTypes = new Set<DocumentFieldType>(["DATE_SIGNED"]);
const roundCoordinate = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 1_000_000) / 1_000_000;
type FieldBatch = { operations: FieldOperation[]; structuralVersion: number; key: string };
type FieldPosition = Pick<DocumentField, "id" | "x" | "y" | "width" | "height">;
const fieldIcons: Record<DocumentFieldType, LucideIcon> = {
  SIGNATURE: FileSignature,
  INITIALS: FileSignature,
  TEXT: Type,
  TEXTAREA: AlignLeft,
  FULL_NAME: UserRound,
  EMAIL: Mail,
  DATE_SIGNED: CalendarCheck2,
  NUMBER: Hash,
  DATE: CalendarDays,
  CHECKBOX: CheckSquare2,
  RADIO: CircleDot,
  DROPDOWN: ListFilter,
  ATTACHMENT: Paperclip,
};

function applyQueuedFieldOperations(
  fields: EditorField[],
  operations: FieldOperation[],
): EditorField[] {
  const now = new Date().toISOString();
  return operations.reduce<EditorField[]>((current, operation) => {
    if (operation.operation === "CREATE") {
      return [...current, {
        ...operation.field,
        id: operation.clientId,
        createdAt: now,
        updatedAt: now,
      }];
    }
    if (operation.operation === "DELETE") {
      return current.filter((field) => field.id !== operation.id);
    }
    return current.map((field) => field.id === operation.field.id
      ? { ...field, ...operation.field, updatedAt: now }
      : field);
  }, fields);
}

function fieldInput(field: EditorField): FieldInput {
  const recipientEnteredValue = field.type === "FULL_NAME" || field.type === "EMAIL";
  return {
    recipientId: field.recipientId,
    type: field.type,
    label: field.label,
    placeholder: field.placeholder,
    pageNumber: field.pageNumber,
    x: field.x,
    y: field.y,
    width: field.width,
    height: field.height,
    required: field.required,
    readOnly: recipientEnteredValue ? false : field.readOnly,
    valueSource: recipientEnteredValue ? "MANUAL" : field.valueSource,
    configuration: field.configuration,
    radioGroupId: field.radioGroupId,
  };
}

function createFieldInput(
  type: DocumentFieldType,
  recipientId: string,
  pageNumber: number,
  x: number,
  y: number,
): FieldInput {
  const systemField = systemFieldTypes.has(type);
  const configuration: Record<string, unknown> = type === "RADIO"
    ? { optionValue: "option-1" }
    : type === "DROPDOWN"
      ? { options: [{ value: "option-1", label: "Option 1" }, { value: "option-2", label: "Option 2" }] }
      : {};

  return {
    recipientId,
    type,
    label: null,
    placeholder: null,
    pageNumber,
    x: roundCoordinate(x),
    y: roundCoordinate(y),
    width: 0.24,
    height: 0.055,
    required: true,
    readOnly: systemField,
    valueSource: systemField ? "SYSTEM" : "MANUAL",
    configuration,
    radioGroupId: type === "RADIO" ? crypto.randomUUID() : null,
  };
}

function CreatorPreviewOverlay({
  preview,
  pageNumber,
}: {
  preview: CreatorSigningPreview;
  pageNumber: number;
}) {
  const recipientById = new Map(preview.recipients.map((recipient) => [recipient.recipientId, recipient]));
  const recipientColor = new Map(
    preview.recipients.map((recipient, index) => [
      recipient.recipientId,
      ["#171717", "#333333", "#4a4a4a", "#5f5f5f", "#737373", "#262626"][index % 6] ?? "#171717",
    ]),
  );

  return (
    <div className="pointer-events-none absolute inset-0" aria-label="Submitted signing values">
      {preview.fields.filter((field) => field.pageNumber === pageNumber).map((field) => {
        const recipient = recipientById.get(field.recipientId);
        const color = recipientColor.get(field.recipientId) ?? "#171717";
        const isSignature = field.type === "SIGNATURE" || field.type === "INITIALS";
        const value = field.value;
        const displayValue = isSignature
          ? field.signatureText ?? (field.submittedAt ? "Signed" : "")
          : field.type === "CHECKBOX"
            ? value === true ? "✓ Selected" : value === false ? "Not selected" : ""
            : typeof value === "string" || typeof value === "number"
              ? String(value)
              : "";
        const isSubmitted = Boolean(field.submittedAt);

        return (
          <div
            key={field.fieldId}
            className="absolute flex min-w-0 items-center justify-center overflow-hidden rounded border px-1.5 py-1 text-center text-xs shadow-sm"
            style={{
              left: `${field.x * 100}%`,
              top: `${field.y * 100}%`,
              width: `${field.width * 100}%`,
              height: `${field.height * 100}%`,
              borderColor: color,
              color,
              backgroundColor: `${color}18`,
            }}
            title={`${field.label || field.type.replaceAll("_", " ")} · ${recipient?.name ?? "Recipient"} · ${isSubmitted ? "Submitted" : "Pending"}`}
          >
            {isSignature && field.signaturePreviewUrl ? (
              <Image
                src={field.signaturePreviewUrl}
                alt={`${recipient?.name ?? "Recipient"} submitted ${field.type.toLowerCase()}`}
                width={240}
                height={80}
                unoptimized
                className="max-h-full max-w-full object-contain"
              />
            ) : displayValue ? (
              <span className={isSignature ? "truncate font-serif text-base italic" : "break-words font-medium"}>
                {displayValue}
              </span>
            ) : (
              <span className="truncate text-[10px] font-medium">
                {field.label || field.type.replaceAll("_", " ")} · {recipient?.name ?? "Recipient"} · Pending
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FieldProperties({
  field,
  recipients,
  busy,
  onSave,
  onDelete,
  onDuplicate,
}: {
  field: EditorField;
  recipients: EditorRecipient[];
  busy: boolean;
  onSave: (operation: FieldOperation) => void;
  onDelete: () => void;
  onDuplicate?: () => void;
}) {
  const [recipientId, setRecipientId] = useState(field.recipientId);
  const [label, setLabel] = useState(field.label ?? "");
  const [placeholder, setPlaceholder] = useState(field.placeholder ?? "");
  const [pageNumber, setPageNumber] = useState(String(field.pageNumber));
  const [x, setX] = useState(String(field.x));
  const [y, setY] = useState(String(field.y));
  const [width, setWidth] = useState(String(field.width));
  const [height, setHeight] = useState(String(field.height));
  const [required, setRequired] = useState(field.required);
  const [radioGroupId, setRadioGroupId] = useState(field.radioGroupId ?? "");
  const [radioOptionValue, setRadioOptionValue] = useState(String(field.configuration?.optionValue ?? ""));
  const initialOptions = Array.isArray(field.configuration?.options)
    ? field.configuration.options.map((option) => {
      if (typeof option !== "object" || option === null || !("value" in option) || !("label" in option)) return "";
      return `${String(option.value)}|${String(option.label)}`;
    }).join("\n")
    : "";
  const [dropdownOptions, setDropdownOptions] = useState(initialOptions);
  const [prefill, setPrefill] = useState(field.valueSource === "PREFILLED");
  const [prefilledValue, setPrefilledValue] = useState(String(field.configuration?.prefilledValue ?? ""));
  const canPrefill = prefillableTypes.has(field.type);
  const FieldIcon = fieldIcons[field.type];
  const fieldName = field.type.toLowerCase().replaceAll("_", " ");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const configuration = { ...(field.configuration ?? {}) };
    if (field.type === "RADIO") configuration.optionValue = radioOptionValue.trim();
    if (field.type === "DROPDOWN") {
      configuration.options = dropdownOptions.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
        const separator = line.indexOf("|");
        return separator < 0
          ? { value: line.trim(), label: "" }
          : { value: line.slice(0, separator).trim(), label: line.slice(separator + 1).trim() };
      });
    }
    if (canPrefill) {
      if (prefill) {
        configuration.prefilledValue = field.type === "NUMBER" ? Number(prefilledValue)
          : field.type === "CHECKBOX" ? prefilledValue === "true" : prefilledValue;
      } else {
        delete configuration.prefilledValue;
      }
    }

    onSave({
      operation: "UPDATE",
      field: {
        ...fieldInput(field),
        id: field.id,
        recipientId,
        label: label.trim() || null,
        placeholder: placeholder.trim() || null,
        pageNumber: Number(pageNumber),
        x: Number(x),
        y: Number(y),
        width: Number(width),
        height: Number(height),
        required,
        readOnly: canPrefill ? prefill : field.readOnly,
        valueSource: canPrefill ? prefill ? "PREFILLED" : "MANUAL" : field.valueSource,
        configuration,
        radioGroupId: field.type === "RADIO" ? radioGroupId.trim() : null,
      },
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="flex items-center gap-3 border-b bg-muted/35 px-5 py-4 pr-14">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><FieldIcon size={19} aria-hidden /></span>
        <div className="min-w-0">
          <DialogTitle className="truncate text-base">{field.label || `Edit ${fieldName}`}</DialogTitle>
          <DialogDescription className="capitalize text-xs">{fieldName} · Page {field.pageNumber}</DialogDescription>
        </div>
      </div>
      <div className="space-y-4 p-5">
      <label className="grid gap-2 text-sm font-medium">
        <span>Assigned recipient<RequiredMark /></span>
        <FieldAdornment icon={UserRound}>
          <select required className="h-10 rounded-xl border bg-background px-3" value={recipientId} onChange={(event) => setRecipientId(event.target.value)} disabled={busy}>
            {recipients.filter((recipient) => recipient.role !== "CC").map((recipient) => (
              <option key={recipient.id} value={recipient.id}>{recipient.name} · {recipient.role}</option>
            ))}
          </select>
        </FieldAdornment>
      </label>
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium">
        <span><CheckSquare2 aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />Required field</span>
        <input className="size-4 accent-primary" type="checkbox" checked={required} onChange={(event) => setRequired(event.target.checked)} disabled={busy} />
      </label>
      {canPrefill && (
        <div className="grid gap-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={prefill} onChange={(event) => setPrefill(event.target.checked)} disabled={busy} />
            <span><WandSparkles aria-hidden="true" className="me-2 inline-block size-4 align-text-bottom text-muted-foreground" />Prefill value</span>
          </label>
          {prefill && (
            <label className="grid gap-2 text-sm font-medium"><span>Value<RequiredMark /></span>
              {field.type === "CHECKBOX" || field.type === "DROPDOWN" ? (
                <FieldAdornment icon={ListFilter}>
                  <select required value={prefilledValue} className="h-10 rounded-lg border bg-background px-3" disabled={busy}
                    onChange={(event) => setPrefilledValue(event.target.value)}>
                    <option value="">Choose a value</option>
                    {field.type === "CHECKBOX" ? <><option value="true">Checked</option><option value="false">Unchecked</option></>
                      : dropdownOptions.split(/\r?\n/).map((line, index) => {
                        const [value, label] = line.split("|");
                        return value.trim() && label?.trim() ? <option key={index} value={value.trim()}>{label.trim()}</option> : null;
                      })}
                  </select>
                </FieldAdornment>
              ) : <Input icon={FieldIcon} required value={prefilledValue} disabled={busy} type={field.type === "NUMBER" ? "number" : field.type === "DATE" ? "date" : "text"}
                step={field.type === "NUMBER" ? "any" : undefined} onChange={(event) => setPrefilledValue(event.target.value)} />}
            </label>
          )}
        </div>
      )}
      <details className="rounded-lg border px-3 py-2" open={!field.label || (field.type === "DROPDOWN" && !initialOptions)}>
        <summary className="cursor-pointer text-sm font-medium">Advanced settings</summary>
        <div className="mt-3 space-y-3">
      <label className="grid gap-2 text-sm font-medium">Label
        <Input icon={Tag} value={label} maxLength={200} onChange={(event) => setLabel(event.target.value)} disabled={busy} />
      </label>
      <label className="grid gap-2 text-sm font-medium">Placeholder
        <Input icon={Type} value={placeholder} maxLength={200} onChange={(event) => setPlaceholder(event.target.value)} disabled={busy} />
      </label>
      {field.type === "RADIO" && (
        <>
          <label className="grid gap-2 text-sm font-medium"><span>Radio group ID<RequiredMark /></span>
            <Input icon={Hash} aria-required="true" value={radioGroupId} maxLength={100} onChange={(event) => setRadioGroupId(event.target.value)} disabled={busy} />
          </label>
          <label className="grid gap-2 text-sm font-medium"><span>Option value<RequiredMark /></span>
            <Input icon={CircleDot} aria-required="true" value={radioOptionValue} maxLength={100} onChange={(event) => setRadioOptionValue(event.target.value)} disabled={busy} />
          </label>
        </>
      )}
      {field.type === "DROPDOWN" && (
        <label className="grid gap-2 text-sm font-medium"><span>Options<RequiredMark /></span>
          <FieldAdornment icon={ListFilter} multiline>
            <textarea aria-required="true"
              className="min-h-24 rounded-xl border bg-background px-3 py-2 text-sm"
              value={dropdownOptions}
              onChange={(event) => setDropdownOptions(event.target.value)}
              disabled={busy}
              aria-describedby="dropdown-option-help"
            />
          </FieldAdornment>
          <span id="dropdown-option-help" className="text-xs font-normal text-muted-foreground">One option per line, formatted as value|label.</span>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        {[
          ["Page", pageNumber, setPageNumber],
          ["X (0–1)", x, setX],
          ["Y (0–1)", y, setY],
          ["Width", width, setWidth],
          ["Height", height, setHeight],
        ].map(([name, value, setter]) => (
          <label key={name as string} className="grid gap-2 text-xs font-medium">
            <span>{name as string}<RequiredMark /></span>
            <Input icon={Ruler}
              type="number"
              step={name === "Page" ? 1 : 0.000001}
              min={name === "Page" ? 1 : name === "Width" || name === "Height" ? 0.000001 : 0}
              max={name === "Page" ? undefined
                : name === "Width" ? 1 - Number(x)
                  : name === "Height" ? 1 - Number(y) : 1}
              required
              value={value as string}
              onChange={(event) => (setter as (value: string) => void)(event.target.value)}
              disabled={busy}
            />
          </label>
        ))}
      </div>
        </div>
      </details>
      {field.valueSource === "SYSTEM" && (
        <p className="text-xs leading-5 text-muted-foreground">System-populated fields are read-only and use the server-managed value source.</p>
      )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t bg-muted/35 px-4 py-3">
        <Button type="button" size="icon" variant="ghost" className="text-destructive hover:text-destructive" aria-label="Delete field" title="Delete field (Delete key)" disabled={busy} onClick={onDelete}>
          <Trash2 size={16} />
        </Button>
        <div className="flex gap-2">
          {onDuplicate && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onDuplicate}>Duplicate</Button>}
          <Button size="sm" type="submit" disabled={busy}><Save size={15} /> Save field</Button>
        </div>
      </div>
    </form>
  );
}

export function PreparationWorkspace(props:
  | { envelopeId: string; initialView?: "PREPARE" | "LIVE"; fromTemplate?: boolean }
  | { templateId: string }
) {
  const templateId = "templateId" in props ? props.templateId : "";
  const envelopeId = "envelopeId" in props ? props.envelopeId : "";
  const fromTemplate = "fromTemplate" in props && props.fromTemplate;
  const initialView = "initialView" in props ? props.initialView ?? "PREPARE" : "PREPARE";
  const backHref = templateId ? `/templates/${templateId}?step=placeholders` : `/envelopes/${envelopeId}`;
  const reviewHref = templateId ? `/templates/${templateId}?step=review` : `/envelopes/${envelopeId}?send=1${fromTemplate ? "&fromTemplate=1" : ""}`;
  const router = useRouter();
  const queryClient = useQueryClient();
  const envelopeQuery = useEnvelopeDetail(envelopeId, true);
  const isOffline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const envelope = envelopeQuery.data;
  const templateQuery = useQuery({
    queryKey: templatePreparationKey(templateId),
    queryFn: ({ signal }) => templatePreparationService.get(templateId, signal),
    enabled: Boolean(templateId),
  });
  const template = templateId ? templateQuery.data : undefined;
  const query = templateId ? templateQuery : envelopeQuery;
  const title = template?.template.name ?? envelope?.title;
  const structuralVersion = template?.template.structuralVersion ?? envelope?.structuralVersion;
  const documentInfo = useMemo(() => template?.document
    ? { ...template.document, fields: template.fields }
    : envelope?.document ?? null, [template, envelope?.document]);
  const recipients = useMemo<EditorRecipient[]>(() => template
    ? template.recipients.map((recipient) => ({ ...recipient, name: recipient.roleName }))
    : envelope?.recipients ?? [], [template, envelope?.recipients]);
  const readOnly = template?.template.status === "ARCHIVED";
  const [pageNumber, setPageNumber] = useState(1);
  const [pageCount, setPageCount] = useState(documentInfo?.pageCount ?? 0);
  const [fieldType, setFieldType] = useState<DocumentFieldType>("SIGNATURE");
  const [chosenRecipient, setRecipientId] = useState("");
  const [autoFill, setAutoFill] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [paletteCollapsed, setPaletteCollapsed] = useState(false);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const propertiesPanel = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [fitPage, setFitPage] = useState(false);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const fieldAnchor = useRef<HTMLButtonElement | null>(null);
  const [anchorPosition, setAnchorPosition] = useState<CSSProperties>();
  const [viewMode, setViewMode] = useState<"PREPARE" | "LIVE" | "FINALIZED">(initialView);
  const [dragPosition, setDragPosition] = useState<FieldPosition | null>(null);
  const [queuedOperations, setQueuedOperations] = useState<FieldOperation[]>([]);
  const dragPositionRef = useRef<FieldPosition | null>(null);
  const pointerRenderFrame = useRef<number | null>(null);
  const queuedOperationsRef = useRef<FieldOperation[]>([]);
  const inFlightBatch = useRef<FieldBatch | null>(null);
  const expectedStructuralVersion = useRef<number | null>(null);
  const saveScheduler = useRef<FieldSaveScheduler | null>(null);
  const savePromise = useRef<Promise<void> | null>(null);
  const dragRef = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    width: number;
    height: number;
    field: EditorField;
    resize: boolean;
  } | null>(null);

  const schedulePointerRender = () => {
    if (pointerRenderFrame.current !== null) return;
    pointerRenderFrame.current = requestAnimationFrame(() => {
      pointerRenderFrame.current = null;
      setDragPosition(dragPositionRef.current);
    });
  };

  useEffect(() => () => {
    if (pointerRenderFrame.current !== null) {
      cancelAnimationFrame(pointerRenderFrame.current);
    }
  }, []);

  const finalizationQuery = useQuery({
    queryKey: ["finalization", envelopeId, envelope?.currentRevisionId],
    queryFn: () => finalizationService.status(envelopeId, envelope?.currentRevisionId ?? ""),
    enabled: Boolean(envelope?.currentRevisionId),
    refetchInterval: (query) => {
      const status = query.state.data?.finalizationStatus;
      return !isOffline && (status === "PENDING" || status === "PROCESSING") ? 5_000 : false;
    },
  });
  const creatorPreviewQuery = useQuery({
    queryKey: ["creator-signing-preview", envelopeId, envelope?.currentRevisionId],
    queryFn: () => revisionService.creatorSigningPreview(envelopeId, envelope?.currentRevisionId ?? ""),
    enabled: viewMode === "LIVE" && Boolean(envelope?.currentRevisionId),
    refetchInterval: !isOffline && ["SENT", "IN_PROGRESS", "FINALIZING"].includes(envelope?.status ?? "")
      ? 4_000
      : false,
    refetchIntervalInBackground: false,
  });
  const sourceAssetId = viewMode === "LIVE" ? creatorPreviewQuery.data?.sourceAssetId : documentInfo?.sourceAssetId;
  const sourcePdfQuery = useQuery({
    queryKey: ["workspace-source-pdf", sourceAssetId],
    queryFn: async ({ signal }) => {
      const access = await fileService.downloadUrl(sourceAssetId!);
      return fileService.fetchPdfBlob(access.downloadUrl, signal);
    },
    enabled: Boolean(sourceAssetId && viewMode !== "FINALIZED"),
    staleTime: Infinity,
    gcTime: 60_000,
  });
  const [sourceView, setSourceView] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    const blob = sourcePdfQuery.data;
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const frame = requestAnimationFrame(() => setSourceView({ blob, url }));
    return () => { cancelAnimationFrame(frame); URL.revokeObjectURL(url); };
  }, [sourcePdfQuery.data]);
  const finalizedPdfQuery = useQuery({
    queryKey: ["finalized-pdf-preview", envelopeId, envelope?.currentRevisionId],
    queryFn: async () => {
      if (!envelope?.currentRevisionId) throw new Error("There is no issued revision.");
      const access = await finalizationService.signedDownload(envelopeId, envelope.currentRevisionId);
      return fileService.fetchPdf(access.url);
    },
    enabled: viewMode === "FINALIZED" && finalizationQuery.data?.finalizationStatus === "COMPLETED",
    staleTime: 4 * 60 * 1000,
    gcTime: 0,
  });
  useEffect(() => {
    const objectUrl = finalizedPdfQuery.data;
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [finalizedPdfQuery.data]);

  const fields = useMemo(
    () => documentInfo
      ? applyQueuedFieldOperations(
        documentInfo.fields,
        queuedOperations,
      )
      : [],
    [documentInfo, queuedOperations],
  );
  const selectedField = fields.find((field) => field.id === selectedFieldId) ?? null;
  const activeRecipients = useMemo(
    () => recipients.filter((recipient) => recipient.role !== "CC"),
    [recipients],
  );
  const recipientId = activeRecipients.some(({ id }) => id === chosenRecipient)
    ? chosenRecipient : activeRecipients[0]?.id ?? "";
  const sourceUrl = sourceView && sourceView.blob === sourcePdfQuery.data ? sourceView.url : undefined;
  const displayedPdf = viewMode === "FINALIZED" ? finalizedPdfQuery.data : sourceUrl;
  const displayedPdfLoading = viewMode === "FINALIZED" ? finalizedPdfQuery.isLoading
    : sourcePdfQuery.isLoading || Boolean(sourcePdfQuery.data && !sourceUrl) || (viewMode === "LIVE" && creatorPreviewQuery.isPending);
  const displayedPdfError = viewMode === "FINALIZED" ? finalizedPdfQuery.error
    : viewMode === "LIVE" && !sourceAssetId ? creatorPreviewQuery.error ?? new Error("The issued revision source is unavailable.")
    : sourcePdfQuery.error;

  const save = useMutation({
    mutationFn: async ({ operations, structuralVersion, key }: FieldBatch) => templateId
      ? { ...await templatePreparationService.saveFields(templateId, structuralVersion, operations, key), scope: "template" as const }
      : { ...await fieldService.save(envelopeId, structuralVersion, operations, key), scope: "envelope" as const },
    retry: (failureCount, error) => error instanceof GraphQLRequestError && shouldRetrySave(
      failureCount,
      useConnectivityStore.getState().browserOnline,
      error.statusCode,
      error.errors.length > 0,
    ),
    retryDelay: (attempt) => saveRetryDelay(attempt),
    onSuccess: (result) => {
      inFlightBatch.current = null;
      expectedStructuralVersion.current = result.structuralVersion;
      setQueuedOperations(queuedOperationsRef.current);
      if (result.scope === "template") {
        queryClient.setQueryData<TemplatePreparation>(templatePreparationKey(templateId), (current) => {
          if (!current || current.template.configurationVersion > result.configurationVersion) return current;
          return {
            ...current, fields: result.fields,
            template: { ...current.template, configurationVersion: result.configurationVersion },
          };
        });
        return;
      }
      queryClient.setQueryData<EnvelopeDetail>(envelopeQueryKeys.detail(envelopeId), (current) => {
        if (!current?.document) return current;
        return {
          ...current,
          structuralVersion: result.structuralVersion,
          document: { ...current.document, fields: result.fields },
        };
      });
    },
    onError: showErrorToast,
  });

  const savedTemplateFields = !isOffline && !save.isPending && !save.isError && queuedOperations.length === 0;
  const readiness = useTemplateReadiness(templateId, template?.template.configurationVersion,
    Boolean(documentInfo) && savedTemplateFields);

  useEffect(() => {
    if (structuralVersion !== undefined && queuedOperationsRef.current.length === 0 && !inFlightBatch.current && !save.isPending) {
      expectedStructuralVersion.current = structuralVersion;
    }
  }, [structuralVersion, save.isPending]);

  useEffect(() => {
    if (queuedOperations.length === 0 && !save.isPending && !save.isError) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [queuedOperations.length, save.isError, save.isPending]);

  const flushQueuedOperations = async (): Promise<void> => {
    saveScheduler.current?.cancel();
    if (savePromise.current) return savePromise.current;
    if (structuralVersion === undefined || (!inFlightBatch.current && !queuedOperationsRef.current.length)) return;

    const request = (async () => {
      while (inFlightBatch.current || queuedOperationsRef.current.length) {
        if (!inFlightBatch.current) {
          inFlightBatch.current = {
            operations: queuedOperationsRef.current.slice(0, 100),
            structuralVersion: expectedStructuralVersion.current ?? structuralVersion,
            key: crypto.randomUUID(),
          };
          queuedOperationsRef.current = queuedOperationsRef.current.slice(100);
        }
        await save.mutateAsync(inFlightBatch.current);
      }
    })();
    savePromise.current = request;
    try {
      await request;
    } finally {
      if (savePromise.current === request) savePromise.current = null;
    }
  };

  const queueFieldOperation = (operation: FieldOperation) => {
    if (readOnly || isOffline || save.isError) return;
    const next = coalesceFieldOperations(queuedOperationsRef.current, operation);
    queuedOperationsRef.current = next;
    setQueuedOperations([...(inFlightBatch.current?.operations ?? []), ...next]);
    if (next.length > 0) {
      saveScheduler.current ??= new FieldSaveScheduler();
      saveScheduler.current.schedule(() => {
        void flushQueuedOperations().catch(() => undefined);
      });
    } else {
      saveScheduler.current?.cancel();
    }
  };

  const navigateToEnvelope = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (queuedOperationsRef.current.length === 0 && !inFlightBatch.current) return;
    event.preventDefault();
    const href = event.currentTarget.getAttribute("href");
    void flushQueuedOperations()
      .then(() => { if (href) router.push(href); })
      .catch(() => undefined);
  };

  const createAt = (
    element: HTMLDivElement,
    clientX: number,
    clientY: number,
    type = fieldType,
  ) => {
    if (readOnly || isOffline || save.isError || !recipientId) return;
    const bounds = element.getBoundingClientRect();
    const width = 0.24;
    const height = 0.055;
    const x = roundCoordinate(Math.min(1 - width, Math.max(0, (clientX - bounds.left) / bounds.width - width / 2)));
    const y = roundCoordinate(Math.min(1 - height, Math.max(0, (clientY - bounds.top) / bounds.height - height / 2)));
    const field = createFieldInput(type, recipientId, pageNumber, x, y);
    queueFieldOperation({ operation: "CREATE", clientId: crypto.randomUUID(), field });
    if (type === "RADIO") {
      const secondY = y + 2 * height <= 1 ? y + height : y - height;
      queueFieldOperation({ operation: "CREATE", clientId: crypto.randomUUID(), field: {
        ...field, y: roundCoordinate(secondY), configuration: { optionValue: "option-2" },
      } });
    }
  };

  const saveField = (operation: FieldOperation) => queueFieldOperation(operation);
  const deleteField = (field: EditorField) => {
    if (viewMode !== "PREPARE" || readOnly || isOffline || save.isError) return;
    queueFieldOperation({ operation: "DELETE", id: field.id });
    setSelectedFieldId(null);
    setPropertiesOpen(false);
  };
  const handleDeleteKey = (event: React.KeyboardEvent, field: EditorField) => {
    if (event.key !== "Delete" || event.repeat || event.nativeEvent.isComposing) return;
    if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    deleteField(field);
  };

  const openProperties = (anchor = fieldAnchor.current) => {
    const rect = anchor?.getBoundingClientRect();
    if (rect) {
      const fitsBeside = rect.right + 392 <= window.innerWidth;
      const left = Math.min(window.innerWidth - 376 - 16, Math.max(16, fitsBeside ? rect.right + 12 : rect.left));
      const top = Math.max(16, Math.min(window.innerHeight - 380, fitsBeside ? rect.top : rect.bottom + 10));
      setAnchorPosition({ "--field-panel-x": `${left}px`, "--field-panel-y": `${top}px` } as CSSProperties);
    }
    setPropertiesOpen(true);
  };

  const beginDrag = (event: React.PointerEvent<HTMLButtonElement>, field: EditorField, resize = false) => {
    if (readOnly || isOffline || save.isError || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const bounds = event.currentTarget.closest("[data-field-layer]")?.getBoundingClientRect();
    if (!bounds) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    if (!resize) {
      fieldAnchor.current = event.currentTarget;
      event.currentTarget.focus({ preventScroll: true });
    }
    dragRef.current = {
      id: field.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      width: bounds.width,
      height: bounds.height,
      field,
      resize,
    };
    setSelectedFieldId(field.id);
  };

  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const { field, resize } = drag;
    const deltaX = (event.clientX - drag.startX) / drag.width;
    const deltaY = (event.clientY - drag.startY) / drag.height;
    const x = resize ? field.x : roundCoordinate(Math.min(1 - field.width, Math.max(0, field.x + deltaX)));
    const y = resize ? field.y : roundCoordinate(Math.min(1 - field.height, Math.max(0, field.y + deltaY)));
    const width = resize ? roundCoordinate(Math.min(1 - field.x, Math.max(0.01, field.width + deltaX))) : field.width;
    const height = resize ? roundCoordinate(Math.min(1 - field.y, Math.max(0.01, field.height + deltaY))) : field.height;
    const position = { id: drag.id, x, y, width, height };
    dragPositionRef.current = position;
    schedulePointerRender();
  };

  const finishDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const position = dragPositionRef.current;
    const x = position?.id === drag.id ? position.x : drag.field.x;
    const y = position?.id === drag.id ? position.y : drag.field.y;
    dragRef.current = null;
    dragPositionRef.current = null;
    schedulePointerRender();
    const width = position?.id === drag.id ? position.width : drag.field.width;
    const height = position?.id === drag.id ? position.height : drag.field.height;
    if (x === drag.field.x && y === drag.field.y && width === drag.field.width && height === drag.field.height) return;
    queueFieldOperation({
      operation: "UPDATE",
      field: { ...fieldInput(drag.field), id: drag.field.id, x, y, width, height },
    });
  };

  if (query.isLoading) {
    return <PreparationPageSkeleton />;
  }
  if (query.isError || !title) {
    return (
      <Card className="p-6">
        <p role="alert" className="text-sm text-destructive">{getErrorMessage(query.error)}</p>
        <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>Retry</Button>
      </Card>
    );
  }

  if (!documentInfo) {
    return (
      <EmptyState
        icon={Plus}
        title="Add a source PDF first"
        description="Field preparation requires a verified source document."
        action={<Button asChild variant="outline"><Link href={backHref}>{templateId ? "Open template details" : "Open envelope details"}</Link></Button>}
      />
    );
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b bg-card/95 px-4 py-3 backdrop-blur sm:px-6">
        <Link href={backHref} onClick={navigateToEnvelope} className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold" aria-label={`Back to ${title}`}>
          <ArrowLeft size={18} /><span className="max-w-[65vw] truncate sm:max-w-[42vw]">{title}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status"><Badge tone={isOffline || save.isPending || queuedOperations.length || save.isError ? "muted" : "success"}>
            {isOffline ? "Offline" : save.isPending ? "Saving…" : save.isError ? "Save failed" : queuedOperations.length ? "Unsaved changes" : "All changes saved"}
          </Badge></span>
          {queuedOperations.length > 0 && !save.isPending && (
            <Button size="sm" variant="outline" disabled={isOffline} onClick={() => void flushQueuedOperations().catch(() => undefined)}>
              {save.isError ? "Retry save" : "Save now"}
            </Button>
          )}
          {templateId && readiness.ready && (
            <Button size="sm" asChild><Link href={reviewHref} onClick={navigateToEnvelope}><FileCheck2 size={15} /> Review and save</Link></Button>
          )}
          {envelope?.status === "DRAFT" && (isOffline
            ? <Button size="sm" disabled>Review &amp; send</Button>
            : <Button size="sm" asChild><Link href={reviewHref} onClick={navigateToEnvelope}><Send size={15} /> Review &amp; send</Link></Button>
          )}
        </div>
      </header>

      {(templateId || fromTemplate) && <div className="border-b bg-card px-4 py-3 sm:px-6">
        <TemplateSteps step={templateId ? 4 : 2} conversion={!templateId} />
      </div>}
      {templateId && savedTemplateFields && readiness.isError && (
        <div className="flex items-center gap-3 border-b px-4 py-2 text-sm sm:px-6">
          <span role="alert">Could not check template readiness.</span>
          <Button size="sm" variant="outline" onClick={() => void readiness.refetch()}>Retry validation</Button>
        </div>
      )}
      {templateId && savedTemplateFields && !readiness.isError && !readiness.isFetching && Boolean(readiness.result?.errors.length) && (
        <details className="border-b bg-muted/30 px-4 py-2 text-sm sm:px-6">
          <summary className="cursor-pointer font-medium text-muted-foreground">Issues to resolve before review</summary>
          <ul className="space-y-1 py-2 pl-4">
            {readiness.result?.errors.map((issue, index) => {
              const name = recipients.find(({ id }) => id === issue.recipientId)?.name;
              return <li key={`${issue.code}-${index}`}>{name && `${name}: `}{issue.message}</li>;
            })}
          </ul>
        </details>
      )}
      {envelope?.currentRevisionId && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-card px-4 py-2">
          <Button
            size="sm"
            variant={viewMode === "PREPARE" ? "default" : "outline"}
            onClick={() => setViewMode("PREPARE")}
          >
            <MousePointer2 size={15} /> Prepare
          </Button>
          <Button
            size="sm"
            variant={viewMode === "LIVE" ? "default" : "outline"}
            onClick={() => setViewMode("LIVE")}
          >
            <Eye size={15} /> Live signing preview
          </Button>
          <Button
            size="sm"
            variant={viewMode === "FINALIZED" ? "default" : "outline"}
            disabled={finalizationQuery.data?.finalizationStatus !== "COMPLETED"}
            onClick={() => setViewMode("FINALIZED")}
          >
            <FileCheck2 size={15} /> Finalized document
          </Button>
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground" role="status" aria-live="polite">
            {finalizationQuery.data?.finalizationStatus === "COMPLETED" ? (
              <><CheckCircle2 size={14} className="text-success" /> Signed PDF ready</>
            ) : finalizationQuery.data?.finalizationStatus === "PENDING" || finalizationQuery.data?.finalizationStatus === "PROCESSING" ? (
              <><LoaderCircle size={14} className="animate-spin" /> Final PDF processing</>
            ) : (
              <>Source PDF · Revision {creatorPreviewQuery.data?.revisionNumber ?? "issued"}</>
            )}
          </span>
        </div>
      )}

      {viewMode === "LIVE" && (
        <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
          <p className="font-semibold">Live signing preview · issued revision</p>
          <p className="mt-1 text-muted-foreground">
            Only submitted values are shown. Recipient drafts and the editable working configuration are kept separate.
            {creatorPreviewQuery.isFetching ? " Syncing latest signing activity…" : " Updates automatically while recipients are signing."}
          </p>
          {creatorPreviewQuery.isError && (
            <p role="alert" className="mt-2 text-destructive">{getErrorMessage(creatorPreviewQuery.error)}</p>
          )}
        </div>
      )}

      {viewMode === "FINALIZED" && (
        <div className="mb-5 rounded-xl border border-success/30 bg-success/5 p-4 text-sm">
          <p className="font-semibold">Finalized signed PDF</p>
          <p className="mt-1 text-muted-foreground">This is the generated, immutable signed artifact, not the live preview or source PDF.</p>
          {finalizedPdfQuery.isError && (
            <p role="alert" className="mt-2 text-destructive">{getErrorMessage(finalizedPdfQuery.error)}</p>
          )}
        </div>
      )}

      {viewMode === "PREPARE" && save.isError && <p role="alert" className="border-b border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{getErrorMessage(save.error)}</p>}
      {activeRecipients.length === 0 && viewMode === "PREPARE" ? (
        <EmptyState
          icon={Plus}
          title="Add a signer or approver"
          description="The server only permits fields assigned to an active signer or approver."
          action={<Button asChild variant="outline"><Link href={backHref}>Add recipients</Link></Button>}
        />
      ) : (
        <div className={`grid min-w-0 ${viewMode === "PREPARE" ? paletteCollapsed ? "md:grid-cols-[minmax(0,1fr)]" : "md:grid-cols-[218px_minmax(0,1fr)]" : "xl:grid-cols-[minmax(0,1fr)_320px]"}`}>
          {viewMode === "PREPARE" && (
          <aside id="field-palette" aria-label="Field palette" className={`h-fit bg-card p-4 md:min-h-[calc(100dvh-68px)] md:border-r ${paletteCollapsed ? "md:hidden" : ""} ${
            mobilePaletteOpen ? "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:max-h-[68dvh] max-md:overflow-auto max-md:rounded-t-xl max-md:border-t max-md:shadow-xl" : "max-md:hidden"
          }`}>
            <div className="mb-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Field palette</p>
                <Button size="sm" variant="ghost" className="md:hidden" onClick={() => setMobilePaletteOpen(false)}>Close</Button>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Drag a field onto the document, or select it and click a spot.</p>
            </div>
            <label className="mb-4 grid gap-2 text-xs font-medium">
              {templateId ? "Assigned placeholder" : "Assigned recipient"}
              <select
                aria-label="Assign new field to"
                className="h-10 min-w-0 rounded-xl border bg-background px-2 text-xs"
                value={recipientId}
                onChange={(event) => setRecipientId(event.target.value)}
                disabled={isOffline || save.isError}
              >
                <option value="">Choose recipient</option>
                {activeRecipients.map((recipient) => <option key={recipient.id} value={recipient.id}>{recipient.name} · {recipient.role}</option>)}
              </select>
            </label>
            <div role="group" aria-label="Field category" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
              <Button type="button" size="sm" variant={!autoFill ? "outline" : "ghost"} aria-pressed={!autoFill} onClick={() => setAutoFill(false)}>Standard</Button>
              <Button type="button" size="sm" variant={autoFill ? "outline" : "ghost"} aria-pressed={autoFill} onClick={() => setAutoFill(true)}>Auto-fill</Button>
            </div>
            {autoFill && <p className="mb-3 text-xs leading-5 text-muted-foreground">Recipients can enter their name and email. The signing date comes from the server.</p>}
            <div className="grid grid-cols-2 gap-2">
              {fieldTypes.filter((type) => type !== "ATTACHMENT" && automaticTypes.has(type) === autoFill).map((type) => {
                const Icon = fieldIcons[type];
                const active = fieldType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    draggable={!readOnly && !isOffline && !save.isError}
                    onClick={() => { setFieldType(type); setMobilePaletteOpen(false); }}
                    onDragStart={(event) => {
                      setFieldType(type);
                      event.dataTransfer.setData("application/x-field-type", type);
                      event.dataTransfer.effectAllowed = "copy";
                    }}
                    className={`flex min-w-0 flex-col items-center gap-1.5 rounded-lg border px-1 py-2.5 text-center text-xs font-medium transition ${
                      active ? "border-primary/50 bg-primary/10 text-primary ring-1 ring-primary/20" : "hover:border-primary/30 hover:bg-muted/70"
                    } ${isOffline || save.isError ? "cursor-not-allowed opacity-50" : "cursor-grab active:cursor-grabbing"}`}
                    aria-pressed={active}
                    title={`Drag ${type.replaceAll("_", " ")} onto the PDF`}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span className="capitalize">{type.toLowerCase().replaceAll("_", " ")}</span>
                  </button>
                );
              })}
            </div>
          </aside>
          )}

          <Card className="min-w-0 overflow-hidden rounded-none border-0 shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3 sm:p-4">
              {viewMode === "PREPARE" && <Button size="sm" variant="outline" className="md:hidden" aria-expanded={mobilePaletteOpen} aria-controls="field-palette"
                onClick={() => setMobilePaletteOpen((open) => !open)}><Plus size={15} /> Fields</Button>}
              {viewMode === "PREPARE" && <Button size="sm" variant="ghost" className="hidden md:inline-flex" aria-expanded={!paletteCollapsed} aria-controls="field-palette" onClick={() => setPaletteCollapsed((collapsed) => !collapsed)}>{paletteCollapsed ? "Show palette" : "Hide palette"}</Button>}
              <div className="flex items-center gap-2">
                <Button size="icon" variant="outline" aria-label="Previous PDF page" disabled={pageNumber <= 1} onClick={() => setPageNumber((current) => Math.max(1, current - 1))}>
                  <ArrowLeft size={15} />
                </Button>
                <span className="min-w-24 text-center text-sm font-medium">Page {pageNumber} / {pageCount || documentInfo.pageCount}</span>
                <Button size="icon" variant="outline" aria-label="Next PDF page" disabled={pageNumber >= (pageCount || documentInfo.pageCount)} onClick={() => setPageNumber((current) => Math.min(pageCount || documentInfo.pageCount, current + 1))}>
                  <ChevronRight size={17} />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="PDF zoom controls">
                <Button size="icon" className="size-9" variant="ghost" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}><Minus size={16} /></Button>
                <span className="w-11 text-center text-xs tabular-nums" aria-live="polite">{Math.round(zoom * 100)}%</span>
                <Button size="icon" className="size-9" variant="ghost" aria-label="Zoom in" disabled={zoom >= 2} onClick={() => setZoom((value) => Math.min(2, value + 0.25))}><Plus size={16} /></Button>
                <Button size="sm" variant="ghost" onClick={() => { setFitPage(false); setZoom(1); }}>Fit width</Button>
                <Button size="sm" variant="ghost" onClick={() => { setFitPage(true); setZoom(1); }}>Fit page</Button>
              </div>
              <span className="sr-only">
                {viewMode === "PREPARE"
                  ? recipientId ? `Adding ${fieldType.replaceAll("_", " ").toLowerCase()} for ${activeRecipients.find((recipient) => recipient.id === recipientId)?.name}` : "Choose a recipient to add fields"
                  : viewMode === "LIVE" ? "Read-only · issued revision" : "Read-only · finalized artifact"}
              </span>
            </div>
            <div className="h-[calc(100dvh-9rem)] min-h-80 overflow-auto overscroll-contain bg-muted p-3 sm:p-6">
              {displayedPdfLoading ? (
                <div role="status" aria-label="Loading PDF page">
                  <Skeleton className="mx-auto aspect-[8.5/11] w-full max-w-3xl" />
                </div>
              ) : displayedPdfError || !displayedPdf ? (
                <div className="mx-auto max-w-xl rounded-xl border border-destructive/30 bg-card p-5">
                  <p role="alert" className="text-sm text-destructive">{getErrorMessage(displayedPdfError)}</p>
                  <Button
                    className="mt-3"
                    size="sm"
                    variant="outline"
                    onClick={() => void (viewMode === "FINALIZED" ? finalizedPdfQuery.refetch() : viewMode === "LIVE" && !sourceAssetId ? creatorPreviewQuery.refetch() : sourcePdfQuery.refetch())}
                  >
                    Retry PDF load
                  </Button>
                </div>
              ) : (
                <PdfPageCanvas fileUrl={displayedPdf} pageNumber={pageNumber} onPageCount={setPageCount} zoom={zoom} fitPage={fitPage}>
                  {viewMode === "LIVE" ? (
                    creatorPreviewQuery.data ? (
                      <CreatorPreviewOverlay preview={creatorPreviewQuery.data} pageNumber={pageNumber} />
                    ) : (
                      <div className="absolute inset-0 grid place-items-center bg-background/35">
                        <span className="rounded-full bg-background px-4 py-2 text-sm text-muted-foreground shadow">
                          {creatorPreviewQuery.isError ? "Submitted preview unavailable" : "Loading issued revision values…"}
                        </span>
                      </div>
                    )
                  ) : viewMode === "FINALIZED" ? null : (
                  <div
                    data-field-layer
                    className={`absolute inset-0 ${recipientId && !isOffline && !save.isError ? "cursor-crosshair" : "cursor-default"}`}
                    onClick={(event) => {
                      if (event.target === event.currentTarget) {
                        createAt(event.currentTarget, event.clientX, event.clientY);
                      }
                    }}
                    onDragOver={(event) => {
                      if (event.dataTransfer.types.includes("application/x-field-type")) {
                        event.preventDefault();
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const droppedType = event.dataTransfer.getData("application/x-field-type");
                      if (fieldTypes.includes(droppedType as DocumentFieldType)) {
                        createAt(event.currentTarget, event.clientX, event.clientY, droppedType as DocumentFieldType);
                      }
                    }}
                    role="group"
                    aria-label="PDF page field placement area"
                  >
                    {fields.filter((field) => field.pageNumber === pageNumber).map((field) => {
                      const dragging = dragPosition?.id === field.id;
                      const x = dragging ? dragPosition.x : field.x;
                      const y = dragging ? dragPosition.y : field.y;
                      const owner = activeRecipients.find(({ id }) => id === field.recipientId);
                      const color = recipientColor(owner ?? { id: field.recipientId }).hex;
                      return (
                        <div
                          key={field.id}
                          className={`absolute rounded border border-l-[3px] text-[11px] font-semibold ${
                            selectedFieldId === field.id
                              ? "z-10 ring-2 ring-ring ring-offset-1"
                              : ""
                          } ${field.readOnly ? "border-dashed" : ""}`}
                          style={{
                            color: "#171717", borderColor: color, background: `color-mix(in srgb, ${color} 18%, white)`,
                            left: `${x * 100}%`,
                            top: `${y * 100}%`,
                            width: `${(dragging ? dragPosition.width : field.width) * 100}%`,
                            height: `${(dragging ? dragPosition.height : field.height) * 100}%`,
                          }}
                        >
                        <button type="button" className="flex size-full touch-none items-center justify-center overflow-hidden rounded-sm px-1"
                          aria-label={`${field.type} field, assigned to ${activeRecipients.find((recipient) => recipient.id === field.recipientId)?.name ?? "recipient"}`}
                          title={`${field.label || field.type.replaceAll("_", " ")} · ${activeRecipients.find((recipient) => recipient.id === field.recipientId)?.name ?? "Unassigned"}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedFieldId(field.id);
                            fieldAnchor.current = event.currentTarget;
                          }}
                          onDoubleClick={(event) => openProperties(event.currentTarget)}
                          onKeyDown={(event) => {
                            handleDeleteKey(event, field);
                            if (event.key !== "Enter" && event.key !== " ") return;
                            event.preventDefault();
                            setSelectedFieldId(field.id);
                            openProperties(event.currentTarget);
                          }}
                          onPointerDown={(event) => beginDrag(event, field)}
                          onPointerMove={moveDrag}
                          onPointerUp={finishDrag}
                          onLostPointerCapture={() => {
                            dragRef.current = null;
                            dragPositionRef.current = null;
                            schedulePointerRender();
                          }}
                        >
                          <span className="flex min-w-0 flex-col items-center leading-tight">
                            <span className="truncate">{field.valueSource === "PREFILLED" ? String(field.configuration?.prefilledValue ?? "") : field.label || field.type.replaceAll("_", " ")}{field.required ? " *" : ""}</span>
                            <span className="max-w-full truncate text-[8px] font-medium opacity-75">
                              {activeRecipients.find((recipient) => recipient.id === field.recipientId)?.name ?? "Unassigned"}
                            </span>
                          </span>
                        </button>
                        {selectedFieldId === field.id && !isOffline && (
                          <button type="button" className="absolute -bottom-1.5 -right-1.5 size-4 cursor-nwse-resize touch-none rounded-full border-2 bg-white"
                            style={{ borderColor: color }} aria-label="Drag to resize field"
                            onPointerDown={(event) => beginDrag(event, field, true)} onPointerMove={moveDrag} onPointerUp={finishDrag}
                            onLostPointerCapture={() => { dragRef.current = null; dragPositionRef.current = null; schedulePointerRender(); }}
                            onClick={(event) => event.stopPropagation()} />
                        )}
                        </div>
                      );
                    })}
                    {fields.every((field) => field.pageNumber !== pageNumber) && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
                        <span className="rounded-full bg-background/90 px-3 py-1.5 text-xs text-muted-foreground shadow">
                          <MousePointer2 className="mr-1 inline" size={13} /> Drag a field here, or click to place the selected type
                        </span>
                      </div>
                    )}
                  </div>
                  )}
                </PdfPageCanvas>
              )}
            </div>
          </Card>

          {viewMode === "PREPARE" ? (
            <>
              {selectedField && selectedField.pageNumber === pageNumber && (
                <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center border-t bg-card p-2 md:inset-x-auto md:bottom-4 md:right-4 md:rounded-lg md:border">
                  <Button size="sm" variant="outline" onKeyDown={(event) => handleDeleteKey(event, selectedField)} onClick={() => openProperties()}>Field settings</Button>
                </div>
              )}
              <Dialog open={propertiesOpen && Boolean(selectedField)} onOpenChange={setPropertiesOpen}>
                <DialogContent
                  className="field-settings-panel rounded-2xl p-0 shadow-2xl sm:p-0"
                  overlayClassName="bg-slate-950/15"
                  style={anchorPosition}
                  ref={propertiesPanel}
                  tabIndex={-1}
                  onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    propertiesPanel.current?.focus();
                  }}
                  onKeyDown={(event) => { if (selectedField) handleDeleteKey(event, selectedField); }}
                  onCloseAutoFocus={(event) => {
                    if (fieldAnchor.current?.isConnected) {
                      event.preventDefault();
                      fieldAnchor.current.focus({ preventScroll: true });
                    }
                  }}
                >
                  {selectedField && (
                    <FieldProperties key={`${selectedField.id}-${structuralVersion}`}
                      field={selectedField} recipients={activeRecipients} busy={readOnly || isOffline || save.isError}
                      onSave={(operation) => { saveField(operation); setPropertiesOpen(false); }}
                      onDelete={() => deleteField(selectedField)}
                      onDuplicate={readOnly || selectedField.type === "RADIO" ? undefined : () => {
                        const field = fieldInput(selectedField);
                        const x = roundCoordinate(field.x + 0.03 + field.width <= 1 ? field.x + 0.03 : Math.max(0, field.x - 0.03));
                        const y = roundCoordinate(field.y + 0.03 + field.height <= 1 ? field.y + 0.03 : Math.max(0, field.y - 0.03));
                        saveField({ operation: "CREATE", clientId: crypto.randomUUID(), field: { ...field, x, y } });
                        setPropertiesOpen(false);
                      }}
                    />
                  )}
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <Card className="h-fit p-5">
              <h2 className="font-semibold">{viewMode === "LIVE" ? "Signing progress" : "Final document"}</h2>
              {viewMode === "LIVE" ? (
                creatorPreviewQuery.isLoading ? (
                  <div role="status" aria-label="Loading issued revision"><SkeletonList rows={2} /></div>
                ) : creatorPreviewQuery.data ? (
                  <div className="mt-4 space-y-3">
                    {creatorPreviewQuery.data.recipients.map((recipient) => (
                      <div key={recipient.recipientId} className="flex items-start justify-between gap-3 border-b pb-3 last:border-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{recipient.name}</p>
                          <p className="text-xs text-muted-foreground">{recipient.role.replaceAll("_", " ")}</p>
                        </div>
                        <Badge tone={recipient.status === "COMPLETED" ? "success" : "muted"}>
                          {recipient.status.replaceAll("_", " ")}
                        </Badge>
                      </div>
                    ))}
                    <p className="text-xs text-muted-foreground">
                      {creatorPreviewQuery.data.fields.filter((field) => field.submittedAt).length} submitted field values shown.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">Signing progress is not available.</p>
                )
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {finalizationQuery.data?.finalizationStatus === "COMPLETED"
                      ? "The immutable signed PDF is ready to preview."
                      : "The signed PDF becomes available after finalization."}
                  </p>
                  {finalizedPdfQuery.isLoading && <p className="flex items-center gap-2 text-xs text-muted-foreground"><CircularProgress label="Opening signed PDF" /> Loading signed PDF…</p>}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </>
  );
}
