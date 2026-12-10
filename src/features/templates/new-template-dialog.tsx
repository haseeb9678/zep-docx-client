"use client";

import { FieldAdornment } from "@/components/ui/field-adornment";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, FileText, Mail, AlignLeft, MessageSquareText, ListOrdered } from "lucide-react";
import { useRef, useState } from "react";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/graphql-client";
import { useConnectivityStore } from "@/stores/connectivity-store";
import type { TemplateSummary } from "@/types/api";
import { templateService } from "./template-service";
import { TemplateSteps } from "./template-steps";

const initialDetails = {
  name: "",
  subject: "",
  description: "",
  message: "",
  signingMode: "SEQUENTIAL" as TemplateSummary["signingMode"],
};

export function NewTemplateDialog({ open, onOpenChange, onCreated, restoreFocus }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (template: TemplateSummary) => void;
  restoreFocus: () => void;
}) {
  const [details, setDetails] = useState(initialDetails);
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const submitting = useRef(false);
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const create = useMutation({
    mutationFn: () => {
      const input = {
        ...details,
        name: details.name.trim(),
        subject: details.subject.trim(),
        description: details.description.trim() || null,
        message: details.message.trim() || null,
      };
      const fingerprint = JSON.stringify(input);
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, key: crypto.randomUUID() };
      return templateService.create(input, attempt.current.key);
    },
    onSuccess: (template) => {
      attempt.current = null;
      setDetails(initialDetails);
      onCreated(template);
    },
    onSettled: () => { submitting.current = false; },
  });
  const canSubmit = !offline && !create.isPending && Boolean(details.name.trim() && details.subject.trim());

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!submitting.current) onOpenChange(next); }}>
      <DialogContent className="max-w-[730px] p-5 sm:p-8" hideClose={create.isPending}
        onPointerDownOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => { if (submitting.current) event.preventDefault(); }}
        onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}>
        <div className="mb-8"><TemplateSteps step={1} /></div>
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">New template</DialogTitle>
          <DialogDescription>Set the template details, then upload a source PDF.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit || submitting.current) return;
          submitting.current = true;
          create.mutate();
        }}>
          <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2" disabled={create.isPending}>
            <label className="grid gap-2 text-sm font-medium"><span>Template name<RequiredMark /></span>
              <Input icon={FileText} required value={details.name} maxLength={255} onChange={(event) => setDetails({ ...details, name: event.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-medium"><span>Default email subject<RequiredMark /></span>
              <Input icon={Mail} required value={details.subject} maxLength={255} onChange={(event) => setDetails({ ...details, subject: event.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">Description
              <Input icon={AlignLeft} value={details.description} maxLength={1000}
                onChange={(event) => setDetails({ ...details, description: event.target.value })} />
            </label>
            <label className="grid gap-2 text-sm font-medium sm:col-span-2">Default email message
              <FieldAdornment icon={MessageSquareText} multiline>
                <textarea className="min-h-24 rounded-xl border bg-background px-3 py-2"
                  value={details.message} maxLength={5000} onChange={(event) => setDetails({ ...details, message: event.target.value })} />
              </FieldAdornment>
            </label>
            <label className="grid gap-2 text-sm font-medium">Signing mode
              <FieldAdornment icon={ListOrdered}>
                <select className="h-11 rounded-xl border bg-background px-3" value={details.signingMode}
                  onChange={(event) => setDetails({ ...details, signingMode: event.target.value as TemplateSummary["signingMode"] })}>
                  <option value="SEQUENTIAL">Sequential</option>
                  <option value="PARALLEL">Parallel</option>
                </select>
              </FieldAdornment>
            </label>
          </fieldset>
          {offline && <p role="status" className="mt-4 text-sm text-warning">Reconnect to create a template.</p>}
          {create.isError && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {getErrorMessage(create.error)}
          </p>}
          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="ghost" disabled={create.isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={!canSubmit}>
              {create.isPending ? "Creating draft…" : create.isError ? "Retry" : "Continue to PDF upload"} <ArrowRight size={16} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
