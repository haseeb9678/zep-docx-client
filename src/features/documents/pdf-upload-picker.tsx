"use client";

import { FileUp, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LinearProgress } from "@/components/shared/progress-indicators";
import { fileService, type UploadedAsset } from "@/features/files/file-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";

export function PdfUploadPicker({
  onUploaded,
  onUploadingChange,
  disabled = false,
  required = false,
}: {
  onUploaded: (asset: UploadedAsset, file: File) => Promise<void>;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryFile, setRetryFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  useEffect(() => () => controllerRef.current?.abort(), []);

  const upload = async (file?: File) => {
    if (!file || disabled || controllerRef.current) return;
    setError(null);
    setRetryFile(null);
    setProgress(0);
    const controller = new AbortController();
    controllerRef.current = controller;
    onUploadingChange?.(true);
    try {
      const asset = await fileService.uploadSourcePdf(
        file,
        setProgress,
        controller.signal,
      );
      if (!controller.signal.aborted) await onUploaded(asset, file);
    } catch (uploadError) {
      if (!(controller.signal.aborted && uploadError instanceof Error && uploadError.message === "Upload canceled.")) {
        setError(getErrorMessage(uploadError));
        setRetryFile(file);
      }
    } finally {
      controllerRef.current = null;
      onUploadingChange?.(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div
      className={`grid min-h-64 place-items-center rounded-2xl border border-dashed p-6 transition sm:p-10 ${
        disabled ? "bg-muted/40 opacity-60" : "bg-card hover:border-primary/50"
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) event.dataTransfer.dropEffect = "copy";
      }}
      onDrop={(event) => {
        event.preventDefault();
        if (disabled || controllerRef.current) return;
        if (event.dataTransfer.files.length > 1) {
          setError("Choose one PDF for this document.");
          return;
        }
        void upload(event.dataTransfer.files[0]);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        disabled={disabled || progress !== null}
        aria-label="Choose a PDF file"
        aria-required={required || undefined}
        onChange={(event) => void upload(event.target.files?.[0])}
      />
      {progress === null ? (
        <div className="flex flex-col items-center text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary">
            <FileUp size={20} />
          </span>
          <p className="mt-3 text-sm font-semibold">Drop a PDF here or browse{required && <RequiredMark />}</p>
          <p className="mt-1 text-xs text-muted-foreground">One PDF up to 50 MiB. Your workspace may have a lower upload limit.</p>
          <Button
            type="button"
            className="mt-4"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </Button>
          {retryFile && <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={() => void upload(retryFile)}>Retry upload</Button>}
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <LoaderCircle size={16} className="animate-spin text-primary" />
              {progress === 100 ? "Verifying upload…" : `Uploading PDF · ${progress}%`}
            </div>
            {progress < 100 && <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Cancel upload"
              onClick={() => controllerRef.current?.abort()}
            >
              <X size={16} />
            </Button>}
          </div>
          <LinearProgress value={progress} label="PDF upload progress" className="mt-3" />
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}
