"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Check,
  FileUp,
  Files,
  Plus,
  Trash2,
  UserRoundPlus,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { PdfUploadPicker } from "@/features/documents/pdf-upload-picker";
import { documentService } from "@/features/documents/document-service";
import type { UploadedAsset } from "@/features/files/file-service";
import { useEnvelopeDetail, envelopeQueryKeys } from "@/features/envelopes/envelope-hooks";
import { envelopeService } from "@/features/envelopes/envelope-service";
import { recipientService } from "@/features/recipients/recipient-service";
import { templateService } from "@/features/templates/template-service";
import { useTemplateList } from "@/features/templates/template-hooks";
import { useCurrentUser } from "@/features/users/user-hooks";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import type { RecipientRole } from "@/types/api";
import { Badge } from "@/components/ui/badge";
import { EnvelopeSetupPageSkeleton } from "@/components/shared/page-loading-skeletons";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { z } from "zod";

const setupSteps = [
  { id: "document", label: "Document" },
  { id: "recipients", label: "Recipients" },
  { id: "prepare", label: "Prepare" },
  { id: "send", label: "Review & send" },
] as const;

type SetupStep = (typeof setupSteps)[number]["id"];
type SourceMode = "upload" | "template";
const emailAddress = z.email();


function Stepper({ activeIndex }: { activeIndex: number }) {
  return (
    <ol aria-label="Document setup progress" className="mb-8 flex items-start justify-center">
      {setupSteps.map((step, index) => {
        const complete = index < activeIndex;
        const active = index === activeIndex;
        return (
          <li key={step.id} className="flex min-w-0 items-start">
            <div className="flex min-w-0 flex-col items-center">
              <span
                aria-current={active ? "step" : undefined}
                className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${
                  complete ? "bg-success/15 text-success" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {complete ? <Check size={14} /> : index + 1}
              </span>
              <span className={`mt-2 hidden max-w-24 truncate text-center text-xs font-medium sm:block ${
                active ? "text-primary" : "text-muted-foreground"
              }`}>
                {step.label}
              </span>
            </div>
            {index < setupSteps.length - 1 && (
              <span className={`mx-2 mt-3 w-8 border-t border-dashed sm:mx-4 sm:w-16 ${
                complete ? "border-success" : "border-border"
              }`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function DocumentCreationWorkspace() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sourceMode, setSourceMode] = useState<SourceMode | null>(null);
  const [file, setFile] = useState<UploadedAsset | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [titles, setTitles] = useState<Record<SourceMode, string>>({ upload: "", template: "" });
  const [uploading, setUploading] = useState(false);
  const [draftId, setDraftId] = useState<string | null>(null);
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const attempt = useRef<{ createKey: string; attachKey: string; envelopeId?: string } | null>(null);
  const templatesQuery = useTemplateList({ first: 50, status: "ACTIVE" }, sourceMode === "template");
  const selectedTemplate = templatesQuery.data?.items.find((item) => item.id === templateId);
  const title = sourceMode ? titles[sourceMode] : "";
  const setTitle = (value: string) => {
    if (sourceMode) setTitles((current) => ({ ...current, [sourceMode]: value }));
  };

  const create = useMutation({
    mutationFn: async () => {
      const documentTitle = title.trim();
      if (!documentTitle) throw new Error("Enter a document title.");
      const current = attempt.current ??= { createKey: crypto.randomUUID(), attachKey: crypto.randomUUID() };
      if (sourceMode === "template" && selectedTemplate) {
        const envelope = await templateService.createEnvelopeFromTemplate(selectedTemplate.id, {
          expectedConfigurationVersion: selectedTemplate.configurationVersion,
          title: documentTitle,
          subject: selectedTemplate.subject,
          message: selectedTemplate.message,
        }, current.createKey);
        return envelope.envelopeId;
      }
      if (sourceMode !== "upload" || !file) throw new Error("Choose a source document.");
      if (!current.envelopeId) {
        const envelope = await envelopeService.create({
          title: documentTitle,
          subject: `Please review and sign: ${documentTitle}`.slice(0, 255),
        }, current.createKey);
        current.envelopeId = envelope.id;
        setDraftId(envelope.id);
        void queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.all });
      }
      await documentService.add(current.envelopeId, file.id, documentTitle, current.attachKey);
      return current.envelopeId;
    },
    onSuccess: (id) => {
      void queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.all });
      router.replace(`/envelopes/${id}/setup?step=recipients`);
    },
  });

  const pending = uploading || create.isPending || create.isSuccess;
  const close = () => {
    if (!pending) router.replace(draftId ? `/envelopes/${draftId}/setup` : "/envelopes");
  };
  const selectMode = (mode: SourceMode) => {
    setSourceMode(mode);
    attempt.current = null;
    create.reset();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent
        className="max-w-[730px] p-5 sm:p-8"
        onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
        onPointerDownOutside={(event) => event.preventDefault()}
        hideClose={pending}
      >
        <Stepper activeIndex={0} />
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">
            {sourceMode === "upload" ? "Upload your document" : sourceMode === "template" ? "Use a saved template" : "Start a new document"}
          </DialogTitle>
          <DialogDescription>
            {sourceMode === "upload" ? "Choose a single PDF to prepare for signing." : sourceMode === "template" ? "Choose an active template to create a separate agreement." : "Upload a PDF or use a saved template."}
          </DialogDescription>
        </DialogHeader>
        {sourceMode === null ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ["upload", FileUp, "Upload a PDF", "Start with a file from this device."],
              ["template", Files, "Use a saved template", "Reuse a document and its fields."],
            ] as const).map(([mode, Icon, label, description]) => (
              <button key={mode} type="button" onClick={() => selectMode(mode)}
                className="flex min-h-36 items-start gap-4 rounded-xl border bg-background p-4 text-left hover:border-primary hover:bg-accent/35 focus-visible:outline-2 focus-visible:outline-ring sm:flex-col">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon size={20} aria-hidden="true" /></span>
                <span><span className="block font-semibold">{label}</span><span className="mt-1 block text-sm text-muted-foreground">{description}</span></span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={(event) => { event.preventDefault(); if (!pending && !offline) create.mutate(); }} className="space-y-4">
            {sourceMode === "upload" && (file ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-accent/40 p-4">
                <FileUp size={20} className="text-primary" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{file.originalFilename}</p><p className="text-xs text-muted-foreground">Verified PDF · {file.pageCount} pages</p></div>
                {!draftId && <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => { setFile(null); attempt.current = null; create.reset(); }}>Change file</Button>}
              </div>
            ) : <PdfUploadPicker disabled={offline} onUploadingChange={setUploading} onUploaded={async (asset) => {
              setFile(asset);
              setTitle(asset.originalFilename.replace(/\.pdf$/i, "").slice(0, 255));
            }} />)}
            {sourceMode === "template" && (
              <label className="grid gap-2 text-sm font-medium">Template
                <select required value={templateId} disabled={pending} className="h-11 rounded-lg border bg-background px-3"
                  onChange={(event) => {
                    setTemplateId(event.target.value);
                    setTitle(templatesQuery.data?.items.find((item) => item.id === event.target.value)?.name ?? "");
                    attempt.current = null;
                    create.reset();
                  }}>
                  <option value="">{templatesQuery.isPending ? "Loading templates…" : "Select a template"}</option>
                  {templatesQuery.data?.items.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
                {templatesQuery.isError && <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => void templatesQuery.refetch()}>Retry loading templates</Button>}
                {templatesQuery.data?.items.length === 0 && <span className="text-xs text-muted-foreground">No active templates. <Link className="text-primary underline" href="/templates">Manage templates</Link></span>}
              </label>
            )}
            {(file && sourceMode === "upload" || selectedTemplate && sourceMode === "template") && (
              <label className="grid gap-2 text-sm font-medium">Document title
                <Input value={title} maxLength={255} required disabled={pending || Boolean(draftId)} onChange={(event) => {
                  setTitle(event.target.value);
                  attempt.current = null;
                  create.reset();
                }} />
              </label>
            )}
            {create.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{getErrorMessage(create.error)}</p>}
            {offline && <p role="status" className="text-sm text-warning">Reconnect to continue.</p>}
            <div className="flex flex-wrap justify-between gap-3 pt-3">
              <Button type="button" variant="ghost" disabled={pending || Boolean(draftId)} onClick={() => setSourceMode(null)}><ArrowLeft size={16} /> Back</Button>
              <Button type="submit" disabled={pending || offline || !title.trim() || !(sourceMode === "upload" ? file : selectedTemplate)}>
                {pending && !uploading ? "Saving draft…" : create.isError ? "Retry" : "Continue to recipients"} <ArrowRight size={16} />
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function EnvelopeSetupWorkspace({ envelopeId }: { envelopeId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const requestedStep = searchParams.get("step") as SetupStep | null;
  const step = setupSteps.some((item) => item.id === requestedStep) ? requestedStep! : "document";
  const stepIndex = setupSteps.findIndex((item) => item.id === step);
  const envelopeQuery = useEnvelopeDetail(envelopeId);
  const userQuery = useCurrentUser();
  const envelope = envelopeQuery.data;
  const recipients = [...(envelope?.recipients ?? [])].sort((a, b) => a.signingOrder - b.signingOrder);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<RecipientRole>("SIGNER");
  const [pendingAsset, setPendingAsset] = useState<UploadedAsset | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const attachKey = useRef<{ assetId: string; key: string } | null>(null);
  const recipientKey = useRef<{ fingerprint: string; key: string } | null>(null);

  const goToStep = (nextStep: SetupStep) => {
    router.push(`/envelopes/${envelopeId}/setup?step=${nextStep}`, { scroll: false });
  };
  const invalidateEnvelope = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.detail(envelopeId) }),
      queryClient.invalidateQueries({ queryKey: envelopeQueryKeys.all }),
    ]);
  };

  const addRecipient = useMutation({
    mutationFn: () => {
      const input = { name: name.trim(), email: email.trim(), role };
      const fingerprint = JSON.stringify(input);
      if (recipientKey.current?.fingerprint !== fingerprint) {
        recipientKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return recipientService.add(envelopeId, input, recipientKey.current.key);
    },
    onSuccess: async () => {
      recipientKey.current = null;
      setName("");
      setEmail("");
      setRole("SIGNER");
      toast.success("Recipient added.");
      await invalidateEnvelope();
    },
    onError: showErrorToast,
  });

  const removeRecipient = useMutation({
    mutationFn: (id: string) => recipientService.remove(envelopeId, id, false),
    onSuccess: invalidateEnvelope,
    onError: showErrorToast,
  });

  const updateOrder = useMutation({
    mutationFn: ({
      recipientIds,
      signingMode,
      expectedConfigurationVersion,
    }: {
      recipientIds: string[];
      signingMode: "SEQUENTIAL" | "PARALLEL";
      expectedConfigurationVersion: number;
    }) => recipientService.updateOrder(
      envelopeId,
      recipientIds,
      signingMode,
      expectedConfigurationVersion,
    ),
    onSuccess: invalidateEnvelope,
    onError: showErrorToast,
  });

  const attachDocument = async (asset: UploadedAsset, filename: string) => {
    if (!attachKey.current || attachKey.current.assetId !== asset.id) {
      attachKey.current = { assetId: asset.id, key: crypto.randomUUID() };
    }
    try {
      await documentService.add(envelopeId, asset.id, filename, attachKey.current.key);
      attachKey.current = null;
      setPendingAsset(null);
      setUploadError(null);
      toast.success("PDF uploaded and verified.");
      await invalidateEnvelope();
      goToStep("recipients");
    } catch (error) {
      setPendingAsset(asset);
      setUploadError(getErrorMessage(error));
    }
  };

  if (envelopeQuery.isLoading) {
    return <EnvelopeSetupPageSkeleton />;
  }
  if (envelopeQuery.isError || !envelope) {
    return (
      <Card className="p-6">
        <p role="alert" className="text-sm text-destructive">
          Could not load this draft. {getErrorMessage(envelopeQuery.error)}
        </p>
        <Button className="mt-4" variant="outline" onClick={() => void envelopeQuery.refetch()}>Retry</Button>
      </Card>
    );
  }
  if (envelope.status !== "DRAFT") {
    return (
      <EmptyState
        icon={Check}
        title="This document has already been issued"
        description="Continue managing its current status and signing evidence from the envelope details."
        action={<Button asChild variant="outline"><Link href={`/envelopes/${envelopeId}`}>Open details</Link></Button>}
      />
    );
  }

  const document = envelope.document;
  const hasSigningRecipient = recipients.some((recipient) =>
    recipient.role === "SIGNER" || recipient.role === "APPROVER",
  );
  const canContinueToPrepare = Boolean(document && hasSigningRecipient);
  const recipientEditingDisabled = offline || updateOrder.isPending || addRecipient.isPending || removeRecipient.isPending;
  const moveRecipient = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (!envelope || target < 0 || target >= recipients.length) return;
    const reordered = [...recipients];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    updateOrder.mutate({
      recipientIds: reordered.map((recipient) => recipient.id),
      signingMode: envelope.signingMode,
      expectedConfigurationVersion: envelope.configurationVersion,
    });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/envelopes/${envelopeId}`} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Save draft and exit
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone="muted">Draft · {envelope.title}</Badge>
          <Button size="icon" variant="ghost" asChild aria-label="Close document setup" title="Close">
            <Link href={`/envelopes/${envelopeId}`}><X size={17} /></Link>
          </Button>
        </div>
      </div>
      <Stepper activeIndex={stepIndex} />
      <div className="mb-6 text-center">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {step === "document" ? "Upload your document" : setupSteps[stepIndex]?.label}
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Your draft is saved as you go.
        </p>
      </div>

      {step === "document" && (
        <Card className="mx-auto max-w-3xl p-5 sm:p-7">
          <CardHeader className="p-0">
            <CardTitle className="text-base">{document ? "Source document added" : "Upload your document"}</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">
              Add one PDF to this draft.
            </p>
          </CardHeader>
          {document ? (
            <div className="mt-5 rounded-xl border bg-muted/25 p-4">
              <p className="font-medium">{document.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {document.pageCount} page(s) · {document.sourceAsset.originalFilename} · verified
              </p>
              <Button className="mt-4" onClick={() => goToStep("recipients")}>
                Continue to recipients <ArrowRight size={15} />
              </Button>
            </div>
          ) : pendingAsset ? (
            <div className="mt-5 rounded-xl border p-4">
              <p className="text-sm font-semibold">PDF uploaded; document attachment needs attention</p>
              <p className="mt-1 truncate text-sm text-muted-foreground">{pendingAsset.originalFilename}</p>
              {uploadError && <p role="alert" className="mt-3 text-sm text-destructive">{uploadError}</p>}
              <Button className="mt-4" onClick={() => void attachDocument(pendingAsset, pendingAsset.originalFilename)}>
                Retry document attachment
              </Button>
            </div>
          ) : (
            <div className="mt-5">
              <PdfUploadPicker
                disabled={offline}
                onUploaded={(asset, file) => attachDocument(asset, file.name)}
              />
            </div>
          )}
        </Card>
      )}

      {step === "recipients" && (
        <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)]">
          <Card className="p-5 sm:p-6">
            <CardHeader className="p-0">
              <CardTitle className="text-base">People filling out this document</CardTitle>
              <p className="text-sm leading-6 text-muted-foreground">Signers and approvers receive invitations by email. CC recipients receive the completed agreement.</p>
            </CardHeader>
            {recipients.length > 0 && (
              <div className="mt-4 divide-y rounded-xl border px-4">
                {recipients.map((recipient, index) => (
                  <div key={recipient.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{recipient.name}</p>
                      <p className="truncate text-sm text-muted-foreground">{recipient.email}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {envelope.signingMode === "SEQUENTIAL" && recipient.role !== "CC" && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Move ${recipient.name} earlier`}
                            disabled={recipientEditingDisabled || index === 0}
                            onClick={() => moveRecipient(index, -1)}
                          >
                            <ArrowUp size={14} />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Move ${recipient.name} later`}
                            disabled={recipientEditingDisabled || index === recipients.length - 1}
                            onClick={() => moveRecipient(index, 1)}
                          >
                            <ArrowDown size={14} />
                          </Button>
                        </>
                      )}
                      <Badge tone="muted">{recipient.role}</Badge>
                      <Button size="icon" variant="ghost" aria-label={`Remove ${recipient.name}`}
                        className="size-9"
                        disabled={recipientEditingDisabled || document?.fields.some((field) => field.recipientId === recipient.id)}
                        onClick={() => removeRecipient.mutate(recipient.id)}>
                        <Trash2 size={15} className="text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {recipients.length === 0 && (
              <div className="mt-4 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                No recipients have been added to this draft yet.
              </div>
            )}

            <div className="mt-5 border-t pt-5">
              <h3 className="text-sm font-semibold">Add a person</h3>
              {userQuery.data && (
                <Button
                  className="mt-3"
                  size="sm"
                  variant="outline"
                  type="button"
                  disabled={recipientEditingDisabled}
                  onClick={() => {
                    setName(`${userQuery.data.firstName} ${userQuery.data.lastName ?? ""}`.trim());
                    setEmail(userQuery.data.email);
                    setRole("SIGNER");
                  }}
                >
                  <UserRoundPlus size={15} /> Add myself as a signer
                </Button>
              )}
              {userQuery.isError && (
                <p role="alert" className="mt-3 text-xs text-destructive">
                  Your profile could not be loaded. You can still add a recipient manually.
                </p>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-medium">
                  Full name
                  <Input value={name} maxLength={200} onChange={(event) => {
                    setName(event.target.value);
                    recipientKey.current = null;
                  }} />
                </label>
                <label className="grid gap-2 text-sm font-medium">
                  Email
                  <Input type="email" autoComplete="email" value={email} maxLength={254} onChange={(event) => {
                    setEmail(event.target.value);
                    recipientKey.current = null;
                  }} />
                </label>
                <label className="grid gap-2 text-sm font-medium sm:col-span-2">
                  Role
                  <select
                    className="h-11 rounded-xl border bg-background px-3"
                    value={role}
                    onChange={(event) => {
                      setRole(event.target.value as RecipientRole);
                      recipientKey.current = null;
                    }}
                  >
                    <option value="SIGNER">Signer</option>
                    <option value="APPROVER">Approver</option>
                    <option value="CC">CC</option>
                  </select>
                </label>
              </div>
              <Button
                className="mt-4"
                disabled={!name.trim() || !emailAddress.safeParse(email.trim()).success || recipientEditingDisabled}
                onClick={() => addRecipient.mutate()}
              >
                {addRecipient.isPending ? "Adding…" : "Add recipient"} <Plus size={15} />
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col p-5 sm:p-6">
            <div>
              <h2 className="font-semibold">Signing order</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Choose sequential or parallel signing. In sequential mode, use the arrows to reorder signers; CC recipients do not sign.
              </p>
              <label className="mt-4 grid gap-2 text-sm font-medium">
                Apply signing order
                <select
                  className="h-11 rounded-xl border bg-background px-3"
                  value={envelope.signingMode}
                  disabled={recipientEditingDisabled}
                  onChange={(event) => updateOrder.mutate({
                    recipientIds: recipients.map((recipient) => recipient.id),
                    signingMode: event.target.value as "SEQUENTIAL" | "PARALLEL",
                    expectedConfigurationVersion: envelope.configurationVersion,
                  })}
                >
                  <option value="SEQUENTIAL">Sequential</option>
                  <option value="PARALLEL">Parallel</option>
                </select>
              </label>
              <div className="mt-5 flex items-center gap-2 text-sm">
                <span className="grid size-8 place-items-center rounded-full bg-accent text-primary"><Check size={15} /></span>
                {recipients.length} recipient(s) saved
              </div>
            </div>
            <div className="mt-auto pt-6">
              {canContinueToPrepare && !recipientEditingDisabled ? (
                <Button className="w-full" asChild><Link href={`/envelopes/${envelopeId}/prepare`}>Prepare document <ArrowRight size={15} /></Link></Button>
              ) : <Button className="w-full" disabled>Prepare document <ArrowRight size={15} /></Button>}
              {!document && <p className="mt-2 text-xs text-muted-foreground">Add the source PDF before continuing.</p>}
              {!hasSigningRecipient && <p className="mt-2 text-xs text-muted-foreground">Add at least one signer or approver before continuing.</p>}
            </div>
          </Card>
        </div>
      )}
      {step !== "document" && (
        <Button className="mt-5" size="sm" variant="ghost" onClick={() => goToStep(step === "recipients" ? "document" : step === "prepare" ? "recipients" : "prepare")}>
          <ArrowLeft size={15} /> Back
        </Button>
      )}

      {step === "prepare" && (
        <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-[minmax(0,1fr)_minmax(260px,0.7fr)]">
          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Place and review fields</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Assign signature and data fields to the right recipients. Required fields and document geometry are validated by the server before issuing.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild>
                <Link href={`/envelopes/${envelopeId}/prepare`}>Open preparation editor <ArrowRight size={15} /></Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/envelopes/${envelopeId}`}>Envelope details</Link>
              </Button>
            </div>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="font-semibold">Draft checklist</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2"><Check size={15} className="text-success" /> Source PDF attached</li>
              <li className="flex items-center gap-2"><Check size={15} className="text-success" /> {recipients.length} recipient(s) assigned</li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <span className="size-3.5 rounded-full border" /> {document?.fields.length ?? 0} field(s) in working configuration
              </li>
            </ul>
            <Button
              className="mt-5 w-full"
              variant="outline"
              onClick={() => goToStep("send")}
              disabled={!canContinueToPrepare}
            >
              Continue to review <ArrowRight size={15} />
            </Button>
          </Card>
        </div>
      )}

      {step === "send" && (
        <Card className="mx-auto max-w-3xl p-5 sm:p-7">
          <CardHeader className="p-0">
            <CardTitle className="text-base">Review before sending</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">
              The server validates the current document configuration and issues an immutable revision. Invitation delivery is processed asynchronously.
            </p>
          </CardHeader>
          <dl className="mt-5 divide-y rounded-xl border px-4">
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted-foreground">Document</dt><dd className="text-right font-medium">{envelope.title}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted-foreground">Source</dt><dd className="text-right">{document?.name ?? "Not attached"}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted-foreground">Recipients</dt><dd className="text-right">{recipients.length}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-muted-foreground">Working fields</dt><dd className="text-right">{document?.fields.length ?? 0}</dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            {canContinueToPrepare ? (
              <Button asChild>
                <Link href={`/envelopes/${envelopeId}?send=1`}>Review and send <ArrowRight size={15} /></Link>
              </Button>
            ) : (
              <Button disabled>Review and send <ArrowRight size={15} /></Button>
            )}
            <Button variant="outline" asChild>
              <Link href={`/envelopes/${envelopeId}/prepare`}>Review fields</Link>
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
