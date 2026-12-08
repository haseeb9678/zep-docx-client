"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, Copy, FolderOpen, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { useTemplateList } from "@/features/templates/template-hooks";
import { templateService } from "@/features/templates/template-service";
import { getErrorMessage } from "@/lib/graphql-client";
import { showErrorToast } from "@/lib/toast-notifications";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { templateQueryKeys } from "@/features/templates/template-hooks";
import type { TemplateSummary } from "@/types/api";

export default function TemplatesPage() {
  const query = useTemplateList({ first: 20 });
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [signingMode, setSigningMode] = useState<"SEQUENTIAL" | "PARALLEL">("SEQUENTIAL");
  const [editing, setEditing] = useState<TemplateSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TemplateSummary | null>(null);
  const [validation, setValidation] = useState<{
    templateId: string;
    valid: boolean;
    configurationVersion: number;
    errors: Array<{ code: string; message: string; recipientId: string | null; fieldId: string | null }>;
    warnings: Array<{ code: string; message: string; recipientId: string | null; fieldId: string | null }>;
  } | null>(null);
  const createKey = useRef<{ fingerprint: string; key: string } | null>(null);
  const create = useMutation({
    mutationFn: () => {
      const input = {
        name: name.trim(),
        subject: subject.trim(),
        description: description.trim() || null,
        message: message.trim() || null,
        signingMode,
      };
      const fingerprint = JSON.stringify(input);
      if (createKey.current?.fingerprint !== fingerprint) {
        createKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      return templateService.create(input, createKey.current.key);
    },
    onSuccess: async () => {
      createKey.current = null;
      toast.success("Draft template created.");
      setOpen(false);
      setName("");
      setSubject("");
      setDescription("");
      setMessage("");
      setSigningMode("SEQUENTIAL");
      await queryClient.invalidateQueries({ queryKey: templateQueryKeys.all });
    },
    onError: showErrorToast,
  });
  const update = useMutation({
    mutationFn: () => {
      if (!editing) throw new Error("Choose a template to edit.");
      return templateService.update(editing.id, {
        name: name.trim(),
        subject: subject.trim(),
        description: description.trim() || null,
        message: message.trim() || null,
        signingMode,
        expectedConfigurationVersion: editing.configurationVersion,
      });
    },
    onSuccess: async () => {
      setEditing(null);
      toast.success("Template details updated.");
      await queryClient.invalidateQueries({ queryKey: templateQueryKeys.all });
    },
    onError: showErrorToast,
  });
  const duplicate = useMutation({
    mutationFn: (template: TemplateSummary) =>
      templateService.duplicate(template.id, `${template.name} copy`, crypto.randomUUID()),
    onSuccess: async () => {
      toast.success("Template duplicated as a draft.");
      await queryClient.invalidateQueries({ queryKey: templateQueryKeys.all });
    },
    onError: showErrorToast,
  });
  const remove = useMutation({
    mutationFn: () => {
      if (!deleteTarget) throw new Error("Choose a template to delete.");
      return templateService.remove(deleteTarget.id);
    },
    onSuccess: async () => {
      setDeleteTarget(null);
      toast.success("Template deleted.");
      await queryClient.invalidateQueries({ queryKey: templateQueryKeys.all });
    },
    onError: showErrorToast,
  });
  const validate = useMutation({
    mutationFn: (template: TemplateSummary) => templateService.validate(template.id),
    onSuccess: (result, template) => {
      setValidation({ templateId: template.id, ...result });
      toast[result.valid ? "success" : "warning"](
        result.valid ? "Template is valid for activation." : "Template needs changes before activation.",
      );
    },
    onError: showErrorToast,
  });
  const changeStatus = useMutation({
    mutationFn: ({ template, status }: { template: TemplateSummary; status: "ACTIVE" | "ARCHIVED" }) =>
      templateService.update(template.id, {
        status,
        expectedConfigurationVersion: template.configurationVersion,
      }),
    onSuccess: async (template) => {
      setValidation(null);
      toast.success(template.status === "ACTIVE" ? "Template activated." : "Template archived.");
      await queryClient.invalidateQueries({ queryKey: templateQueryKeys.all });
    },
    onError: showErrorToast,
  });

  const editTemplate = (template: TemplateSummary) => {
    setEditing(template);
    setName(template.name);
    setSubject(template.subject);
    setDescription(template.description ?? "");
    setMessage(template.message ?? "");
    setSigningMode(template.signingMode);
  };

  return (
    <>
      <PageHeading
        title="Templates"
        description="Manage reusable agreements and their default invitations."
        action={
          <Button onClick={() => setOpen((value) => !value)}>
            <Plus size={16} />
            New template
          </Button>
        }
      />

      {open && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-base">Create template</CardTitle></CardHeader>
          <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
            <label className="grid gap-2 text-sm">
              Name
              <Input value={name} maxLength={200} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm">
              Subject
              <Input value={subject} maxLength={255} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">Description
              <Input value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm md:col-span-2">Default message
              <textarea className="min-h-24 rounded-xl border bg-background px-3 py-2" value={message} maxLength={5000} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm">Signing mode
              <select className="h-10 rounded-xl border bg-background px-3" value={signingMode} onChange={(event) => setSigningMode(event.target.value as "SEQUENTIAL" | "PARALLEL")}>
                <option value="SEQUENTIAL">Sequential</option>
                <option value="PARALLEL">Parallel</option>
              </select>
            </label>
            <div className="md:col-span-2">
              <Button disabled={create.isPending || !name.trim() || !subject.trim()} onClick={() => create.mutate()}>
                {create.isPending ? "Creating…" : "Create draft"}
              </Button>
            </div>
          </div>
        </Card>
      )}

      {query.isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      )}
      {query.isError && (
        <Card><div className="p-5 text-sm text-destructive">{getErrorMessage(query.error)}</div></Card>
      )}
      {query.isSuccess && query.data.items.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title="No templates yet"
          description="Create a reusable template. Recipient identities and envelopes remain independent."
        />
      )}
      {query.isSuccess && query.data.items.length > 0 && (
        <div className="grid gap-3">
          {query.data.items.map((template) => (
            <Card key={template.id}>
              <CardHeader className="px-4 py-3.5 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{template.name}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">{template.subject}</p>
                  </div>
                  <Badge tone={template.status === "ACTIVE" ? "success" : "muted"}>
                    {template.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Updated {new Date(template.updatedAt).toLocaleString()}
                </p>
              </CardHeader>
              <div className="flex flex-wrap items-center gap-2 border-t px-4 py-2.5 sm:px-5">
                <Button size="sm" variant="outline" onClick={() => editTemplate(template)}>
                  <Pencil size={14} /> Edit details
                </Button>
                <Button size="sm" variant="outline" disabled={duplicate.isPending} onClick={() => duplicate.mutate(template)}>
                  <Copy size={14} /> Duplicate
                </Button>
                <Button size="sm" variant="outline" disabled={validate.isPending} onClick={() => validate.mutate(template)}>
                  <ShieldCheck size={14} /> Validate
                </Button>
                {template.status === "ACTIVE" ? (
                  <Button size="sm" variant="outline" disabled={changeStatus.isPending} onClick={() => changeStatus.mutate({ template, status: "ARCHIVED" })}>
                    <Archive size={14} /> Archive
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={
                      changeStatus.isPending ||
                      validation?.templateId !== template.id ||
                      validation.configurationVersion !== template.configurationVersion ||
                      !validation.valid
                    }
                    onClick={() => changeStatus.mutate({ template, status: "ACTIVE" })}
                  >
                    Activate
                  </Button>
                )}
                <Button size="icon" variant="ghost" aria-label={`Delete ${template.name}`} onClick={() => setDeleteTarget(template)}>
                  <Trash2 size={15} className="text-destructive" />
                </Button>
              </div>
              {validation?.templateId === template.id && (
                <div className="mx-5 mb-5 rounded-xl border p-3 text-xs">
                  <p className="font-semibold">{validation.valid ? "Validation passed" : "Validation issues"}</p>
                  {validation.errors.map((issue, index) => (
                    <p key={`error-${issue.code}-${index}`} className="mt-2 text-destructive">{issue.message}</p>
                  ))}
                  {validation.warnings.map((issue, index) => (
                    <p key={`warning-${issue.code}-${index}`} className="mt-2 text-warning">{issue.message}</p>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit template details</DialogTitle>
            <DialogDescription>Metadata only. The API does not provide template document, recipient or field editing operations.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <label className="grid gap-2 text-sm font-medium">Name
              <Input value={name} maxLength={200} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Subject
              <Input value={subject} maxLength={255} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Description
              <Input value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Default message
              <textarea className="min-h-24 rounded-xl border bg-background px-3 py-2" value={message} maxLength={5000} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Signing mode
              <select className="h-10 rounded-xl border bg-background px-3" value={signingMode} onChange={(event) => setSigningMode(event.target.value as "SEQUENTIAL" | "PARALLEL")}>
                <option value="SEQUENTIAL">Sequential</option>
                <option value="PARALLEL">Parallel</option>
              </select>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button disabled={!name.trim() || !subject.trim() || update.isPending} onClick={() => update.mutate()}>
              {update.isPending ? "Saving…" : "Save details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(isOpen) => { if (!isOpen) setDeleteTarget(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this template?</DialogTitle>
            <DialogDescription>This removes the template record. Existing envelopes created from it remain independent.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? "Deleting…" : "Delete template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
