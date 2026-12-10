"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { assertMutationAllowed } from "@/stores/connectivity-store";
import { Check, Eraser, ImagePlus, LoaderCircle, PenLine, Type, Undo2, UserRound } from "lucide-react";
import { GraphQLRequestError } from "@/lib/graphql-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RequiredMark } from "@/components/shared/required-mark";
import { Input } from "@/components/ui/input";
import { signingService, type SignatureMethod } from "@/features/signing/signing-service";

type SignatureTab = "typed" | "drawn" | "uploaded";

const signatureStyles = [
  { id: "SCRIPT_1", label: "Flowing", family: "'Signature Allura'", size: 96, variant: "normal" },
  { id: "SCRIPT_2", label: "Classic", family: "'Signature Great Vibes'", size: 88, variant: "normal" },
  { id: "SCRIPT_3", label: "Casual", family: "'Signature Kaushan Script'", size: 72, variant: "normal" },
  { id: "SCRIPT_4", label: "Bold", family: "'Signature Pacifico'", size: 84, variant: "normal" },
] as const;

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not prepare the signature image."));
    }, "image/png");
  });
}

async function imageAsPng(file: File): Promise<Blob> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }
  if (file.size < 1 || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 10 MiB.");
  }
  const image = await createImageBitmap(file);
  try {
    if (image.width > 10_000 || image.height > 10_000 || image.width * image.height > 25_000_000) {
      throw new Error("The selected image dimensions are too large.");
    }
    const scale = Math.min(1, 1800 / image.width, 600 / image.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await canvasBlob(canvas);
    if (png.size > 5 * 1024 * 1024) throw new Error("The converted image exceeds the 5 MiB limit.");
    return png;
  } finally {
    image.close();
  }
}

async function makeTypedSignature(text: string, styleId: string): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 300;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Your browser could not prepare the signature.");
  const style = signatureStyles.find((item) => item.id === styleId) ?? signatureStyles[0];
  const font = `${style.variant} ${style.size}px ${style.family}`;
  const loadedFonts = await document.fonts.load(font, text);
  if (loadedFonts.length === 0) throw new Error("The selected signature font could not be loaded.");
  context.font = font;
  context.fillStyle = "#000000";
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 80);
  return canvas;
}

function fingerprint(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function SignatureAdoptionDialog({
  open,
  onOpenChange,
  fieldId,
  fieldType,
  initialName,
  unavailable = false,
  onAdopt,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fieldId: string;
  fieldType: "SIGNATURE" | "INITIALS";
  initialName: string;
  unavailable?: boolean;
  onAdopt: (artifactId: string, image: Blob, adoptedText?: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const history = useRef<ImageData[]>([]);
  const artifactDraft = useRef<{ fingerprint: string; key: string; assetId: string | null } | null>(null);
  const [tab, setTab] = useState<SignatureTab>("typed");
  const [typedName, setTypedName] = useState(initialName);
  const [styleId, setStyleId] = useState<string>(signatureStyles[0].id);
  const [uploadedImage, setUploadedImage] = useState<Blob | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [readingImage, setReadingImage] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifiedCurrent, setVerifiedCurrent] = useState(false);
  const [saveStage, setSaveStage] = useState<"preparing" | "uploading" | "verifying" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uploadedPreview) return;
    return () => URL.revokeObjectURL(uploadedPreview);
  }, [uploadedPreview]);

  const chooseImage = async (file: File) => {
    if (unavailable || readingImage || saving) return;
    setReadingImage(true);
    setVerifiedCurrent(false);
    setError(null);
    try {
      assertMutationAllowed();
      const image = await imageAsPng(file);
      setUploadedImage(image);
      setUploadedPreview(URL.createObjectURL(image));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be opened.");
    } finally {
      setReadingImage(false);
    }
  };

  const clearDrawing = () => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    history.current = [];
    setHasDrawing(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (saving) return;
    if (!next && tab === "drawn") clearDrawing();
    onOpenChange(next);
  };

  const drawStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (unavailable || saving) return;
    const canvas = event.currentTarget;
    const context = canvas.getContext("2d");
    if (!context) return;
    const bounds = canvas.getBoundingClientRect();
    const point = {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height,
    };
    if (event.type === "pointerdown") {
      if (!event.isPrimary || event.button !== 0) return;
      history.current = [...history.current.slice(-5), context.getImageData(0, 0, canvas.width, canvas.height)];
      canvas.setPointerCapture(event.pointerId);
      context.beginPath();
      context.moveTo(point.x, point.y);
      context.lineTo(point.x + 0.1, point.y + 0.1);
      context.stroke();
    } else {
      if (!canvas.hasPointerCapture(event.pointerId)) return;
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    setVerifiedCurrent(false);
    setError(null);
    setHasDrawing(true);
  };

  const handleAdopt = async () => {
    if (unavailable || saving || readingImage || verifiedCurrent) return;
    setSaving(true);
    setSaveStage("preparing");
    setError(null);
    try {
      assertMutationAllowed();
      let method: SignatureMethod;
      let image: Blob;
      let adoptedText: string | undefined;
      let selectedStyle: string | undefined;

      if (tab === "typed") {
        adoptedText = typedName.trim();
        if (!adoptedText) throw new Error("Enter the name to use for your signature.");
        selectedStyle = styleId;
        image = await canvasBlob(await makeTypedSignature(adoptedText, styleId));
        method = "TYPED";
      } else if (tab === "drawn") {
        if (!hasDrawing || !canvasRef.current) throw new Error("Draw your signature before continuing.");
        image = await canvasBlob(canvasRef.current);
        method = "DRAWN";
      } else {
        if (!uploadedImage) throw new Error("Choose an image to use as your signature.");
        image = uploadedImage;
        method = "UPLOADED";
      }

      const imageFingerprint = fingerprint(await crypto.subtle.digest("SHA-256", await image.arrayBuffer()));
      const contentFingerprint = JSON.stringify([fieldId, method, selectedStyle, adoptedText, imageFingerprint]);
      if (artifactDraft.current?.fingerprint !== contentFingerprint) {
        artifactDraft.current = { fingerprint: contentFingerprint, key: crypto.randomUUID(), assetId: null };
      }
      const draft = artifactDraft.current;
      if (!draft) throw new Error("Could not prepare the signature.");
      setSaveStage("uploading");
      const assetId = draft.assetId ?? await signingService.uploadSignatureAsset(fieldId, image);
      draft.assetId = assetId;
      setSaveStage("verifying");
      const artifact = await signingService.createSignature(
        {
          fieldId,
          method,
          assetId,
          ...(adoptedText && { adoptedText }),
          ...(selectedStyle && { styleId: selectedStyle }),
        },
        draft.key,
      );
      setVerifiedCurrent(true);
      if (method === "DRAWN") clearDrawing();
      onAdopt(artifact.artifactId, image, adoptedText);
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof GraphQLRequestError && cause.statusCode === 409
        ? "This signature is already saved but cannot be reused for this field. Change the signature or choose the original method."
        : "Could not save the signature appearance. Check your connection and retry.");
    } finally {
      setSaving(false);
      setSaveStage(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[600px] sm:p-7" hideClose={saving}>
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">{fieldType === "INITIALS" ? "Create your initials" : "Create your signature"}</DialogTitle>
          <DialogDescription>
            Type, draw, or upload an image. After adoption, your field is saved automatically in the background.
          </DialogDescription>
        </DialogHeader>
        <div role="group" aria-label="Signature method" className="mb-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/60 p-1">
          {([
            ["typed", Type, "Type"],
            ["drawn", PenLine, "Draw"],
            ["uploaded", ImagePlus, "Upload"],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              disabled={unavailable || saving || readingImage}
              onClick={() => { if (tab !== id) setVerifiedCurrent(false); setTab(id); setError(null); }}
              className={`flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium transition ${tab === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
        {tab === "typed" && (
          <div className="space-y-4">
            <label className="grid gap-2 text-sm font-medium">
              <span>{fieldType === "INITIALS" ? "Your initials" : "Your full name"}<RequiredMark /></span>
              <Input icon={UserRound} aria-required="true" value={typedName} maxLength={200} disabled={unavailable || saving}
                onChange={(event) => { setTypedName(event.target.value); setVerifiedCurrent(false); setError(null); }} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              {signatureStyles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  aria-pressed={styleId === style.id}
                  disabled={unavailable || saving}
                  onClick={() => { if (styleId !== style.id) setVerifiedCurrent(false); setStyleId(style.id); setError(null); }}
                  className={`min-h-24 rounded-xl border p-3 text-center transition ${styleId === style.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50"}`}
                >
                  <span className="block truncate text-2xl text-foreground" style={{
                    fontFamily: style.family,
                    fontStyle: style.variant.includes("italic") ? "italic" : "normal",
                    fontWeight: style.variant.includes("bold") ? 700 : 400,
                  }}>{typedName || "Your name"}</span>
                  <span className="mt-2 block text-xs text-muted-foreground">{style.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div hidden={tab !== "drawn"}>
            <p className="mb-2 text-sm text-muted-foreground">Draw below with your mouse, trackpad, or touchscreen.</p>
            <div className="overflow-hidden rounded-xl border bg-white">
              <canvas
                ref={canvasRef}
                width={900}
                height={260}
                aria-label="Draw signature"
                className="block h-auto w-full touch-none cursor-crosshair"
                onPointerDown={(event) => {
                  const context = event.currentTarget.getContext("2d");
                  if (context) {
                    context.strokeStyle = "#000000";
                    context.lineWidth = 6;
                    context.lineCap = "round";
                    context.lineJoin = "round";
                    drawStroke(event);
                  }
                }}
                onPointerMove={drawStroke}
              />
            </div>
            <div className="mt-2 flex gap-4">
            <button type="button" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" onClick={() => {
              setVerifiedCurrent(false);
              setError(null);
              clearDrawing();
            }} disabled={unavailable || saving}>
              <Eraser size={15} /> Clear drawing
            </button>
            <button type="button" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground" disabled={unavailable || saving || !hasDrawing}
              onClick={() => {
                const previous = history.current.pop();
                if (previous) {
                  canvasRef.current?.getContext("2d")?.putImageData(previous, 0, 0);
                  setVerifiedCurrent(false);
                  setError(null);
                }
                if (!history.current.length && previous?.data.every((channel) => channel === 0)) setHasDrawing(false);
              }}><Undo2 size={15} /> Undo</button>
            </div>
        </div>
        {tab === "uploaded" && (
          <div className="space-y-2">
          <label onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files[0];
              if (file) void chooseImage(file);
            }} className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 p-5 text-center hover:bg-muted/40">
            {uploadedPreview
              ? <Image src={uploadedPreview} width={240} height={90} alt="Signature image preview" unoptimized className="max-h-24 object-contain" />
              : <ImagePlus size={24} className="text-primary" />}
            <span className="text-sm font-medium">{readingImage ? "Opening image…" : uploadedImage ? "Replace image" : "Drop an image or browse files"}{!uploadedImage && <RequiredMark />}</span>
            <span className="text-xs text-muted-foreground">PNG, JPEG, or WebP · converted to PNG · up to 10 MiB</span>
            <input
              className="sr-only"
              type="file"
              aria-required={!uploadedImage || undefined}
              accept="image/png,image/jpeg,image/webp"
              disabled={unavailable || saving || readingImage}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (!file) return;
                event.currentTarget.value = "";
                void chooseImage(file);
              }}
            />
          </label>
          {uploadedImage && <button type="button" disabled={unavailable || saving || readingImage}
            className="text-sm text-muted-foreground underline" onClick={() => {
              setVerifiedCurrent(false);
              setError(null);
              setUploadedImage(null);
              setUploadedPreview(null);
            }}>Remove image</button>}
          </div>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {saving && <p role="status" aria-live="polite" className="text-xs text-muted-foreground">
          {saveStage === "preparing" ? "Preparing your signature…" : saveStage === "uploading" ? "Uploading and verifying the image…" : "Verifying your signature…"}
        </p>}
        <DialogFooter>
          <button type="button" className="h-10 rounded-xl border px-4 text-sm font-medium hover:bg-muted" disabled={saving} onClick={() => handleOpenChange(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
            disabled={unavailable || saving || readingImage || verifiedCurrent || (tab === "typed" && !typedName.trim()) || (tab === "drawn" && !hasDrawing) || (tab === "uploaded" && !uploadedImage)}
            onClick={() => void handleAdopt()}
          >
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
            {saving ? saveStage === "preparing" ? "Preparing…" : saveStage === "uploading" ? "Uploading image…" : "Verifying…"
              : verifiedCurrent ? "Signature verified" : "Use this signature"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
