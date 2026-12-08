"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ChevronLeft, ChevronRight, Copy, FolderOpen, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { useTemplateList } from "@/features/templates/template-hooks";
import { templateService } from "@/features/templates/template-service";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { templateQueryKeys } from "@/features/templates/template-hooks";
import type { TemplateSummary } from "@/types/api";

export default function TemplatesPage() {
  return <Suspense fallback={<Skeleton className="h-48" />}><TemplatesFromUrl /></Suspense>;
}

function TemplatesFromUrl() {
  const params = useSearchParams();
  return <TemplateList key={params.toString()} initialSearch={(params.get("search") ?? "").slice(0, 100)} createOnOpen={params.get("create") === "1"} />;
}

function TemplateList({ initialSearch, createOnOpen }: { initialSearch: string; createOnOpen: boolean }) {
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());
  const [status, setStatus] = useState<TemplateSummary["status"] | "">("");
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: "", cursors: [undefined] });
  const filterKey = JSON.stringify([debouncedSearch, status]);
  const cursors = paging.key === filterKey ? paging.cursors : [undefined];
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const query = useTemplateList({ first: 12, after: cursors.at(-1), search: debouncedSearch || undefined, status: status || undefined });
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(createOnOpen);
  const invalidateLists = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: templateQueryKeys.all }),
    queryClient.invalidateQueries({ queryKey: ["envelopes", "overview"] }),
  ]);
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
      await invalidateLists();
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
      await invalidateLists();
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
      await invalidateLists();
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

      <section className="filter-panel mb-4 grid gap-3 sm:grid-cols-[minmax(12rem,22rem)_minmax(10rem,13rem)]" aria-label="Template filters">
        <label className="filter-field">
          <span>Template name</span>
          <span className="relative"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-muted-foreground" />
            <Input className="h-11 pl-9 text-sm" type="search" value={search} maxLength={100} placeholder="Search templates" onChange={(event) => setSearch(event.target.value)} />
          </span>
        </label>
        <div className="filter-field">
          <span id="template-status-filter">Status</span>
          <Select value={status || "all"} onValueChange={(value) => setStatus(value === "all" ? "" : value as TemplateSummary["status"])}>
            <SelectTrigger aria-labelledby="template-status-filter"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="DRAFT">Draft</SelectItem><SelectItem value="ACTIVE">Active</SelectItem><SelectItem value="ARCHIVED">Archived</SelectItem></SelectContent>
          </Select>
        </div>
      </section>
      {query.isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      )}
      {query.isError && (
        <Card><div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm"><p role="alert" className="text-destructive">Could not load templates.</p><Button size="sm" variant="outline" onClick={() => void query.refetch()}>Retry</Button></div></Card>
      )}
      {query.isSuccess && query.data.items.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title={search || status ? "No templates found" : "No templates yet"}
          description={search || status ? "Try a different search or clear the filters." : "Create a reusable template for your next agreement."}
          action={search || status ? <Button size="sm" variant="outline" onClick={() => { setSearch(""); setDebouncedSearch(""); setStatus(""); }}>Clear filters</Button> : <Button size="sm" onClick={() => setOpen(true)}>Create template</Button>}
        />
      )}
      {query.isSuccess && query.data.items.length > 0 && (
        <div className="grid gap-3">
          {query.data.items.map((template) => (
            <Card key={template.id}>
              <CardHeader className="px-4 py-3.5 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 wrap-anywhere">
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

      {query.data && (cursors.length > 1 || query.data.pageInfo.hasNextPage) && (
        <nav aria-label="Template pages" className="mt-4 flex items-center justify-end gap-2 text-sm">
          <Button size="icon" variant="outline" aria-label="Previous page" disabled={cursors.length === 1 || query.isFetching} onClick={() => setPaging({ key: filterKey, cursors: cursors.slice(0, -1) })}><ChevronLeft size={17} /></Button>
          <span aria-live="polite">Page {cursors.length}</span>
          <Button size="icon" variant="outline" aria-label="Next page" disabled={!query.data.pageInfo.hasNextPage || query.isFetching} onClick={() => {
            const cursor = query.data.pageInfo.endCursor;
            if (cursor) setPaging({ key: filterKey, cursors: [...cursors, cursor] });
          }}><ChevronRight size={17} /></Button>
        </nav>
      )}
      <Dialog open={Boolean(editing)} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit template details</DialogTitle>
            <DialogDescription>Update the template’s name, invitation and signing order.</DialogDescription>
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
