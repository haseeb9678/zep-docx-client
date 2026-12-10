"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ChevronLeft, ChevronRight, Copy, FolderOpen, Pencil, Plus, Search, ShieldCheck, Trash2, FileText, Mail, AlignLeft, MessageSquareText, ListOrdered } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { NewTemplateDialog } from "@/features/templates/new-template-dialog";
import { UseTemplateDialog } from "@/features/templates/use-template-dialog";
import { Suspense, useEffect, useRef, useState, type MouseEvent } from "react";
import { toast } from "sonner";

import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { TemplateLayoutPicker, TemplateResults, type TemplateAction, type TemplateLayout } from "@/features/templates/template-results";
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
  const [layout, setLayout] = useState<TemplateLayout>("cards");
  const [sort, setSort] = useState<"NEWEST" | "OLDEST">("NEWEST");
  const [status, setStatus] = useState<TemplateSummary["status"] | "">("");
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: "", cursors: [undefined] });
  const filterKey = JSON.stringify([debouncedSearch, status, sort]);
  const cursors = paging.key === filterKey ? paging.cursors : [undefined];
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const query = useTemplateList({ first: 12, after: cursors.at(-1), search: debouncedSearch || undefined, status: status || undefined, sort });
  const queryClient = useQueryClient();
  const router = useRouter();
  const [mappingId, setMappingId] = useState<string | null>(null);
  const [open, setOpen] = useState(createOnOpen);
  const createButton = useRef<HTMLButtonElement | null>(null);
  const openCreate = (event: MouseEvent<HTMLButtonElement>) => {
    createButton.current = event.currentTarget;
    setOpen(true);
  };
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

  const actionsFor = (template: TemplateSummary): TemplateAction[] => [
    ...(template.status === "ACTIVE" ? [{
      label: "Use template", tone: "primary" as const, onSelect: () => setMappingId(template.id),
    }] : []),
    { label: "Open template", href: `/templates/${template.id}` },
    { label: "Edit details", icon: Pencil, onSelect: () => editTemplate(template) },
    { label: "Duplicate", icon: Copy, disabled: duplicate.isPending, onSelect: () => duplicate.mutate(template) },
    { label: "Validate", icon: ShieldCheck, disabled: validate.isPending, onSelect: () => validate.mutate(template) },
    template.status === "ACTIVE"
      ? {
        label: "Archive",
        icon: Archive,
        disabled: changeStatus.isPending,
        onSelect: () => changeStatus.mutate({ template, status: "ARCHIVED" }),
      }
      : {
        label: "Activate",
        tone: "primary",
        disabled: changeStatus.isPending || validation?.templateId !== template.id ||
          validation.configurationVersion !== template.configurationVersion || !validation.valid,
        onSelect: () => changeStatus.mutate({ template, status: "ACTIVE" }),
      },
    { label: "Delete template", icon: Trash2, tone: "destructive", onSelect: () => setDeleteTarget(template) },
  ];

  const validationFor = (template: TemplateSummary) => validation?.templateId === template.id && (
    <div className="rounded-xl border p-3 text-xs">
      <p className="font-semibold">{validation.valid ? "Validation passed" : "Validation issues"}</p>
      {validation.errors.map((issue, index) => (
        <p key={`error-${issue.code}-${index}`} className="mt-2 text-destructive">{issue.message}</p>
      ))}
      {validation.warnings.map((issue, index) => (
        <p key={`warning-${issue.code}-${index}`} className="mt-2 text-warning">{issue.message}</p>
      ))}
    </div>
  );

  return (
    <>
      <PageHeading
        title="Templates"
        description="Manage reusable agreements and their default invitations."
        action={
          <Button id="new-template-button" type="button" aria-haspopup="dialog" onClick={openCreate}>
            <Plus size={16} />
            New template
          </Button>
        }
      />

      <NewTemplateDialog
        open={open}
        onOpenChange={setOpen}
        restoreFocus={() => (createButton.current ?? document.getElementById("new-template-button"))?.focus()}
        onCreated={(template) => {
          setOpen(false);
          toast.success("Draft template created.");
          void invalidateLists();
          router.push(`/templates/${template.id}?step=upload`);
        }}
      />

      <section className="filter-panel mb-4 grid gap-3 sm:grid-cols-[minmax(12rem,22rem)_minmax(10rem,13rem)_minmax(9rem,12rem)]" aria-label="Template filters">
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
        <label className="filter-field">
          <span>Sort</span>
          <select className="h-11 rounded-xl border bg-background px-3 text-sm" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
            <option value="NEWEST">Newest created</option><option value="OLDEST">Oldest created</option>
          </select>
        </label>
      </section>
      <div className="mb-4 flex justify-end">
        <TemplateLayoutPicker layout={layout} onChange={setLayout} />
      </div>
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
          action={search || status ? <Button size="sm" variant="outline" onClick={() => { setSearch(""); setDebouncedSearch(""); setStatus(""); }}>Clear filters</Button> : <Button size="sm" aria-haspopup="dialog" onClick={openCreate}>Create template</Button>}
        />
      )}
      {query.isSuccess && query.data.items.length > 0 && (
        <TemplateResults layout={layout} templates={query.data.items} actionsFor={actionsFor} validationFor={validationFor} />
      )}

      {query.data && (cursors.length > 1 || query.data.pageInfo.hasNextPage) && (
        <nav aria-label="Template pages" className="mt-4 flex items-center justify-center gap-2 text-sm sm:justify-end sm:pr-14">
          <Button size="icon" variant="outline" aria-label="Previous page" disabled={cursors.length === 1 || query.isFetching} onClick={() => setPaging({ key: filterKey, cursors: cursors.slice(0, -1) })}><ChevronLeft size={17} /></Button>
          <span aria-live="polite">Page {cursors.length}</span>
          <Button size="icon" variant="outline" aria-label="Next page" disabled={!query.data.pageInfo.hasNextPage || query.isFetching} onClick={() => {
            const cursor = query.data.pageInfo.endCursor;
            if (cursor) setPaging({ key: filterKey, cursors: [...cursors, cursor] });
          }}><ChevronRight size={17} /></Button>
        </nav>
      )}
      {mappingId && <UseTemplateDialog id={mappingId} onClose={() => setMappingId(null)} />}
      <Dialog open={Boolean(editing)} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit template details</DialogTitle>
            <DialogDescription>Update the template’s name, invitation and signing order.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <label className="grid gap-2 text-sm font-medium"><span>Name<RequiredMark /></span>
              <Input icon={FileText} aria-required="true" value={name} maxLength={200} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium"><span>Subject<RequiredMark /></span>
              <Input icon={Mail} aria-required="true" value={subject} maxLength={255} onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Description
              <Input icon={AlignLeft} value={description} maxLength={1000} onChange={(event) => setDescription(event.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-medium">Default message
              <FieldAdornment icon={MessageSquareText} multiline>
                <textarea className="min-h-24 rounded-xl border bg-background px-3 py-2" value={message} maxLength={5000} onChange={(event) => setMessage(event.target.value)} />
              </FieldAdornment>
            </label>
            <label className="grid gap-2 text-sm font-medium">Signing mode
              <FieldAdornment icon={ListOrdered}>
                <select className="h-10 rounded-xl border bg-background px-3" value={signingMode} onChange={(event) => setSigningMode(event.target.value as "SEQUENTIAL" | "PARALLEL")}>
                  <option value="SEQUENTIAL">Sequential</option>
                  <option value="PARALLEL">Parallel</option>
                </select>
              </FieldAdornment>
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
