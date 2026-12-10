"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, FileCheck2, FileText, Pencil, Plus, Trash2, UsersRound, ArrowRightLeft, UserRound, Palette } from "lucide-react";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/shared/skeleton";
import { PdfUploadPicker } from "@/features/documents/pdf-upload-picker";
import { VerifiedPdfCard } from "@/features/documents/verified-pdf-card";
import type { UploadedAsset } from "@/features/files/file-service";
import { RecipientDot, recipientColor, recipientPalette } from "@/features/recipients/recipient-color";
import { getErrorMessage } from "@/lib/graphql-client";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { showErrorToast } from "@/lib/toast-notifications";
import type { RecipientRole, TemplateSummary } from "@/types/api";
import { templatePreparationKey, templatePreparationService as preparation, type TemplateRecipient, type TemplatePreparation } from "./template-preparation-service";
import { templateService } from "./template-service";

import { TemplateSteps } from "./template-steps";
import { useTemplateReadiness } from "./use-template-readiness";

const wizardSteps = {
  details: { position: 1, title: "Template details" },
  upload: { position: 2, title: "Upload your source PDF" },
  placeholders: { position: 3, title: "Recipient placeholders" },
  review: { position: 5, title: "Review template" },
} as const;

export function TemplateWizard({ id, step }: { id: string; step: keyof typeof wizardSteps }) {
  const query = useQuery({ queryKey: templatePreparationKey(id), queryFn: ({ signal }) => preparation.get(id, signal) });
  if (query.isPending) return <Skeleton className="h-60" />;
  if (query.isError) return <Card className="space-y-3 p-6"><p role="alert">Could not load the template.</p>
    <Button variant="outline" onClick={() => void query.refetch()}>Retry</Button></Card>;
  const data = query.data;
  return (
    <div className="mx-auto w-full max-w-[900px] space-y-4">
      <Link href="/templates" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} /> All templates
      </Link>
      <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
        <div className="border-b bg-muted/25 px-4 py-5 sm:px-8">
          <TemplateSteps step={wizardSteps[step].position} />
        </div>
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-6 sm:px-8 sm:pt-8">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{wizardSteps[step].title}</h1>
            <p className="mt-1 break-words text-sm text-muted-foreground">{data.template.name}</p>
          </div>
          <Badge tone={data.template.status === "ACTIVE" ? "success" : "muted"}>{data.template.status}</Badge>
        </header>
        <div className="p-5 sm:p-8">
          {step === "details" && <TemplateDetails template={data.template} />}
          {step === "upload" && <TemplateUpload data={data} />}
          {step === "placeholders" && <Placeholders data={data} />}
          {step === "review" && <ReviewTemplate data={data} />}
        </div>
      </div>
    </div>
  );
}

function TemplateDetails({ template }: { template: TemplateSummary }) {
  const router = useRouter();
  const client = useQueryClient();
  const [input, setInput] = useState(() => ({
    name: template.name, subject: template.subject, description: template.description ?? "",
    message: template.message ?? "", signingMode: template.signingMode,
  }));
  const version = useRef(template.configurationVersion);
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const save = useMutation({
    mutationFn: async () => {
      const details = {
        ...input,
        name: input.name.trim(),
        subject: input.subject.trim(),
        description: input.description.trim() || null,
        message: input.message.trim() || null,
      };
      if (
        details.name !== template.name || details.subject !== template.subject ||
        details.description !== template.description || details.message !== template.message ||
        details.signingMode !== template.signingMode
      ) {
        const result = await templateService.update(template.id, { ...details, expectedConfigurationVersion: version.current });
        version.current = result.configurationVersion;
        client.setQueryData<TemplatePreparation>(templatePreparationKey(template.id), (current) =>
          current && current.template.configurationVersion <= result.configurationVersion
            ? { ...current, template: result }
            : current);
      }
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["templates"] });
      router.push(`/templates/${template.id}?step=upload`);
    },
  });
  const canSave = !save.isPending && !offline && Boolean(input.name.trim() && input.subject.trim());

  return (
    <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); if (canSave) save.mutate(); }}>
      <fieldset aria-label="Template settings" disabled={save.isPending} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium"><span>Template name<RequiredMark /></span>
          <Input value={input.name} required maxLength={255} onChange={(event) => setInput({ ...input, name: event.target.value })} />
        </label>
        <label className="grid gap-2 text-sm font-medium"><span>Default email subject<RequiredMark /></span>
          <Input value={input.subject} required maxLength={255} onChange={(event) => setInput({ ...input, subject: event.target.value })} />
        </label>
        <label className="grid gap-2 text-sm font-medium sm:col-span-2">Description
          <Input value={input.description} maxLength={10000} onChange={(event) => setInput({ ...input, description: event.target.value })} />
        </label>
        <label className="grid gap-2 text-sm font-medium sm:col-span-2">Default email message
          <textarea className="min-h-24 rounded-xl border bg-background p-3" value={input.message} maxLength={10000}
            onChange={(event) => setInput({ ...input, message: event.target.value })} />
        </label>
        <label className="grid gap-2 text-sm font-medium">Signing mode
          <select className="h-11 rounded-xl border bg-background px-3" value={input.signingMode}
            onChange={(event) => setInput({ ...input, signingMode: event.target.value as TemplateSummary["signingMode"] })}>
            <option value="SEQUENTIAL">Sequential</option><option value="PARALLEL">Parallel</option>
          </select>
        </label>
      </fieldset>
      {offline && <p role="status" className="text-sm text-warning">Reconnect to save changes.</p>}
      {save.isError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{getErrorMessage(save.error)}</p>}
      <footer className="flex justify-end border-t pt-5">
        <Button type="submit" disabled={!canSave}>
          {save.isPending ? "Saving draft…" : save.isError ? "Retry save" : "Continue to PDF upload"} <ArrowRight size={16} />
        </Button>
      </footer>
    </form>
  );
}

function TemplateUpload({ data }: { data: TemplatePreparation }) {
  const { template, document } = data;
  const router = useRouter();
  const client = useQueryClient();
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const [uploading, setUploading] = useState(false);
  const [asset, setAsset] = useState<UploadedAsset | null>(null);
  const [replacing, setReplacing] = useState(false);
  const canReplace = !data.fields.length && template.status !== "ARCHIVED";
  const nextHref = `/templates/${template.id}?step=placeholders`;
  const attach = useMutation({
    mutationFn: (assetId: string) => preparation.attach(template.id, assetId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["templates"] });
      router.push(nextHref);
    },
  });
  const pending = uploading || attach.isPending;
  const selectedPdf = asset
    ? { name: asset.originalFilename, pageCount: asset.pageCount }
    : replacing ? null : document;
  const canContinue = Boolean(selectedPdf && (!asset || canReplace) && !pending && !offline);

  return (
    <div className="space-y-5">
      {selectedPdf ? (
        <VerifiedPdfCard name={selectedPdf.name} pageCount={selectedPdf.pageCount} disabled={pending || offline}
          onChange={canReplace ? () => {
            setAsset(null);
            setReplacing(true);
            attach.reset();
          } : undefined} />
      ) : (
        <div className="space-y-2">
          <PdfUploadPicker required disabled={!canReplace || offline || attach.isPending}
            onUploadingChange={setUploading}
            onUploaded={async (pdf) => { setAsset(pdf); attach.reset(); }} />
          {document && <Button type="button" size="sm" variant="ghost" disabled={pending}
            onClick={() => setReplacing(false)}>Keep current PDF</Button>}
        </div>
      )}
      {data.fields.length > 0 && <p className="text-xs text-muted-foreground">Remove existing fields to replace this PDF.</p>}
      {offline && <p role="status" className="text-sm text-warning">Reconnect to upload or continue.</p>}
      {attach.isError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{getErrorMessage(attach.error)}</p>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <Button asChild variant="ghost"><Link href={`/templates/${template.id}`}><ArrowLeft size={16} /> Back to details</Link></Button>
        <Button type="button" disabled={!canContinue} onClick={() => {
          if (asset) attach.mutate(asset.id);
          else router.push(nextHref);
        }}>
          {attach.isPending ? "Saving PDF…" : attach.isError ? "Retry attachment" : "Continue to placeholders"} <ArrowRight size={16} />
        </Button>
      </footer>
    </div>
  );
}

function Placeholders({ data }: { data: TemplatePreparation }) {
  const { template, recipients, fields } = data;
  const id = template.id;
  const client = useQueryClient();
  const [edit, setEdit] = useState<TemplateRecipient | "new" | null>(null);
  const [removal, setRemoval] = useState<TemplateRecipient | null>(null);
  const [destination, setDestination] = useState("");
  const required = recipients.filter(({ role }) => role !== "CC");
  const readonly = template.status === "ARCHIVED";
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const fieldCount = new Map<string, number>();
  for (const field of fields) fieldCount.set(field.recipientId, (fieldCount.get(field.recipientId) ?? 0) + 1);
  const order = useMutation({
    mutationFn: (ids: string[]) => preparation.reorderRecipients(id, ids),
    onSuccess: () => client.invalidateQueries({ queryKey: ["templates"] }),
    onError: showErrorToast,
  });
  const remove = useMutation({
    mutationFn: (recipient: TemplateRecipient) => preparation.removeRecipient(id, recipient.id,
      destination === "delete" ? { clearAssignedFields: true } : destination ? { reassignTo: destination } : {}),
    onSuccess: async () => { setRemoval(null); await client.invalidateQueries({ queryKey: ["templates"] }); },
    onError: showErrorToast,
  });

  const readiness = useTemplateReadiness(id, template.configurationVersion,
    Boolean(data.document && required.length) && !offline && !order.isPending && !remove.isPending && !edit);

  function move(recipientId: string, direction: number) {
    const ids = required.map((recipient) => recipient.id);
    const current = ids.indexOf(recipientId);
    const target = current + direction;
    if (current < 0 || target < 0 || target >= ids.length) return;
    [ids[current], ids[target]] = [ids[target], ids[current]];
    order.mutate(ids);
  }

  return (
    <div className="space-y-5">
      {recipients.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Set the roles and signing order for this template.</p>
          <Button size="sm" variant="outline" disabled={readonly || offline} onClick={() => setEdit("new")}><Plus size={15} /> Add placeholder</Button>
        </div>
      ) : (
        <EmptyState icon={UsersRound} title="Add your recipient placeholders"
          description="Use names like Employee, Manager or Witness. You’ll assign people when you use the template."
          action={<Button size="sm" disabled={readonly || offline} onClick={() => setEdit("new")}><Plus size={15} /> Add placeholder</Button>} />
      )}
      {recipients.length > 0 && <ul className="space-y-2">
        {[...required, ...recipients.filter(({ role }) => role === "CC")].map((recipient, index) => (
          <li key={recipient.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/60 px-4 py-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium"><RecipientDot recipient={recipient} />{recipient.roleName}</p>
              <p className="text-sm text-muted-foreground">{recipient.role} · {fieldCount.get(recipient.id) ?? 0} fields
                {recipient.role !== "CC" && template.signingMode === "SEQUENTIAL" && ` · Order ${recipient.signingOrder}`}</p>
            </div>
            <div className="flex items-center gap-1">
              {recipient.role !== "CC" && <>
                <Button variant="ghost" size="icon" aria-label={`Move ${recipient.roleName} up`} disabled={readonly || order.isPending || index === 0} onClick={() => move(recipient.id, -1)}><ArrowUp size={15} /></Button>
                <Button variant="ghost" size="icon" aria-label={`Move ${recipient.roleName} down`} disabled={readonly || order.isPending || index === required.length - 1} onClick={() => move(recipient.id, 1)}><ArrowDown size={15} /></Button>
              </>}
              <Button variant="ghost" size="icon" aria-label={`Edit ${recipient.roleName}`} disabled={readonly || order.isPending} onClick={() => setEdit(recipient)}><Pencil size={15} /></Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${recipient.roleName}`} disabled={readonly || order.isPending}
                onClick={() => { setDestination(""); setRemoval(recipient); }}><Trash2 size={15} /></Button>
            </div>
          </li>
        ))}
      </ul>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <Button asChild variant="ghost"><Link href={`/templates/${id}?step=upload`}><ArrowLeft size={16} /> Back to PDF upload</Link></Button>
        <div className="flex flex-wrap items-center gap-2">
          {data.document && required.length > 0 && (
            <Button asChild variant={readiness.ready ? "outline" : "default"}><Link href={`/templates/${id}/prepare`}>Prepare document <ArrowRight size={16} /></Link></Button>
          )}
          {readiness.ready && (
            <Button asChild><Link href={`/templates/${id}?step=review`}>Review and save <ArrowRight size={16} /></Link></Button>
          )}
        </div>
      </footer>
      {edit && <PlaceholderEditor id={id} recipient={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
      <Dialog open={Boolean(removal)} onOpenChange={(open) => { if (!open && !remove.isPending) setRemoval(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Remove {removal?.roleName}?</DialogTitle>
            <DialogDescription>Choose how to handle this placeholder’s assigned fields.</DialogDescription></DialogHeader>
          {Boolean(removal && fieldCount.get(removal.id)) && (
            <label className="grid gap-2 text-sm font-medium">
              <span>Assigned field action<RequiredMark /></span>
              <FieldAdornment icon={ArrowRightLeft}>
                <select aria-required="true" className="rounded-xl border bg-background p-2" value={destination}
                  onChange={(event) => setDestination(event.target.value)}>
                  <option value="">Choose an action</option><option value="delete">Delete assigned fields</option>
                  {required.filter((recipient) => recipient.id !== removal?.id).map((recipient) =>
                    <option key={recipient.id} value={recipient.id}>Reassign to {recipient.roleName}</option>)}
                </select>
              </FieldAdornment>
            </label>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={remove.isPending} onClick={() => setRemoval(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!removal || remove.isPending || Boolean(fieldCount.get(removal.id) && !destination)}
              onClick={() => { if (removal) remove.mutate(removal); }}>Remove placeholder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PlaceholderEditor({ id, recipient, onClose }: { id: string; recipient?: TemplateRecipient; onClose: () => void }) {
  const client = useQueryClient();
  const [roleName, setName] = useState(recipient?.roleName ?? "");
  const [role, setRole] = useState<RecipientRole>(recipient?.role ?? "SIGNER");
  const [colorIndex, setColor] = useState<number | undefined>(() => recipient
    ? recipientPalette.indexOf(recipientColor(recipient))
    : undefined);
  const update = useMutation({
    mutationFn: async () => {
      if (recipient) await preparation.updateRecipient(id, recipient.id, { roleName, role, colorIndex });
      else await preparation.addRecipient(id, { roleName, role });
    },
    onMutate: async () => {
      if (!recipient || recipient.role !== role) return;
      const key = templatePreparationKey(id);
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<TemplatePreparation>(key);
      client.setQueryData<TemplatePreparation>(key, (data) => data && ({
        ...data, recipients: data.recipients.map((item) => item.id === recipient.id
          ? { ...item, roleName, colorIndex: colorIndex ?? item.colorIndex } : item),
      }));
      return previous;
    },
    onError: (error, _, previous) => {
      if (previous) client.setQueryData(templatePreparationKey(id), previous);
      showErrorToast(error);
    },
    onSuccess: onClose,
    onSettled: () => client.invalidateQueries({ queryKey: ["templates"] }),
  });
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !update.isPending) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{recipient ? "Edit placeholder" : "Add placeholder"}</DialogTitle>
          <DialogDescription>Enter a reusable role name. Actual recipients are assigned when you use the template.</DialogDescription></DialogHeader>
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); if (!update.isPending) update.mutate(); }}>
          <label className="grid gap-1.5 text-sm"><span>Placeholder name<RequiredMark /></span><Input icon={UserRound} value={roleName} required maxLength={100} onChange={(event) => setName(event.target.value)} /></label>
          <label className="grid gap-1.5 text-sm"><span>Role<RequiredMark /></span>
            <FieldAdornment icon={UsersRound}>
              <select required className="rounded-xl border bg-background p-2" value={role} onChange={(event) => setRole(event.target.value as RecipientRole)}>
                <option value="SIGNER">Signer</option><option value="APPROVER">Approver</option><option value="CC">CC</option>
              </select>
            </FieldAdornment>
          </label>
          {recipient && <label className="grid gap-1.5 text-sm">Color
            <FieldAdornment icon={Palette}>
              <select className="rounded-xl border bg-background p-2" value={colorIndex} onChange={(event) => setColor(Number(event.target.value))}>
                {recipientPalette.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
              </select>
            </FieldAdornment>
          </label>}
          <DialogFooter><Button type="submit" disabled={!roleName.trim() || update.isPending}>Save placeholder</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReviewTemplate({ data }: { data: TemplatePreparation }) {
  const client = useQueryClient();
  const router = useRouter();
  const id = data.template.id;
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const validation = useTemplateReadiness(id, data.template.configurationVersion, !offline);
  const save = useMutation({
    mutationFn: (status: TemplateSummary["status"]) => {
      const expectedConfigurationVersion = data.template.configurationVersion;
      return templateService.update(id, { status, expectedConfigurationVersion });
    },
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ["templates"] }); router.push("/templates"); },
    onError: showErrorToast,
  });
  const issues = validation.result?.errors ?? [];
  const backHref = data.document ? `/templates/${id}/prepare` : `/templates/${id}?step=upload`;
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl border bg-accent/25 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><FileText size={19} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 className="break-words text-sm font-semibold">{data.document?.name ?? "Source PDF required"}</h2>
          <p className="text-sm text-muted-foreground">{data.recipients.length} placeholders · {data.fields.length} fields</p>
        </div>
      </div>
      {offline && <p role="status" className="text-sm text-warning">Reconnect to validate this template.</p>}
      {validation.isFetching && <Skeleton className="h-12" />}
      {validation.isError && <Button variant="outline" onClick={() => void validation.refetch()}>Retry validation</Button>}
      {issues.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-destructive">{issues.map((issue, index) => (
        <li key={`${issue.code}-${index}`}>
          {data.recipients.find(({ id }) => id === issue.recipientId)?.roleName && `${data.recipients.find(({ id }) => id === issue.recipientId)?.roleName}: `}{issue.message}
        </li>
      ))}</ul>}
      {validation.ready && <p role="status" className="flex items-center gap-2 text-sm text-success"><FileCheck2 size={17} /> The template is ready to use.</p>}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <Button variant="ghost" asChild><Link href={backHref}><ArrowLeft size={16} /> {data.document ? "Back to preparation" : "Back to PDF upload"}</Link></Button>
        <div className="flex flex-wrap gap-2">
          {data.template.status !== "DRAFT" && (
            <Button variant="outline" disabled={save.isPending || offline} onClick={() => save.mutate("DRAFT")}>Save as draft</Button>
          )}
          {validation.ready && (
            <Button disabled={save.isPending} onClick={() => save.mutate("ACTIVE")}>Save template</Button>
          )}
        </div>
      </footer>
    </div>
  );
}
