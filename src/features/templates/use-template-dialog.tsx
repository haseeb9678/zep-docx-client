"use client";

import { FileText, UserRound, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/shared/skeleton";
import { ContactPicker } from "@/features/contacts/contact-picker";
import { contactName } from "@/features/contacts/contact-service";
import { RecipientDot } from "@/features/recipients/recipient-color";
import { getErrorMessage } from "@/lib/graphql-client";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { templatePreparationKey, templatePreparationService, type TemplatePreparation } from "./template-preparation-service";
import { TemplateSteps } from "./template-steps";
import { templateService } from "./template-service";

interface Assignment { name: string; email: string; contactId?: string }

export function UseTemplateDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" hideClose={pending}>
        <DialogHeader>
          <DialogTitle>Use template</DialogTitle>
          <DialogDescription>Assign a recipient to each signer and approver. You can leave CC placeholders empty.</DialogDescription>
        </DialogHeader>
        <TemplateSteps step={1} conversion />
        <TemplateRecipientMapping id={id} onBack={onClose} setPending={setPending}
          onCreated={(envelopeId) => { onClose(); router.push(`/envelopes/${envelopeId}/prepare?fromTemplate=1`); }} />
      </DialogContent>
    </Dialog>
  );
}

interface MappingActions {
  initialTitle?: string;
  onBack: () => void;
  onCreated: (envelopeId: string) => void;
  setPending: (pending: boolean) => void;
  backLabel?: string;
}

export function TemplateRecipientMapping({ id, ...actions }: MappingActions & { id: string }) {
  const query = useQuery({
    queryKey: templatePreparationKey(id),
    queryFn: ({ signal }) => templatePreparationService.get(id, signal),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (query.isFetching) return <Skeleton className="h-32" />;
  if (query.isSuccess && query.data.template.status === "ACTIVE") {
    return <RecipientMappings key={id} data={query.data} {...actions} />;
  }
  return (
    <>
      <p role="alert" className="text-sm text-destructive">
        {query.isError ? "Could not load the template." : "This template is no longer active."}
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={actions.onBack}>{actions.backLabel ?? "Cancel"}</Button>
        {query.isError && <Button type="button" onClick={() => void query.refetch()}>Retry loading template</Button>}
      </DialogFooter>
    </>
  );
}

function RecipientMappings({ data, initialTitle, onBack, onCreated, setPending, backLabel = "Cancel" }: MappingActions & {
  data: TemplatePreparation;
}) {
  const [{ template, recipients }] = useState(() => data);
  const client = useQueryClient();
  const offline = useConnectivityStore((state) => !state.browserOnline || state.backendReachable === false);
  const attempted = useRef<{ fingerprint: string; key: string } | null>(null);
  const locked = useRef(false);
  const [title, setTitle] = useState(initialTitle ?? template.name);
  const [assignments, setAssignments] = useState<Record<string, Assignment>>(() => Object.fromEntries(
    recipients.map((recipient) => [recipient.id, { name: recipient.defaultName ?? "", email: recipient.defaultEmail ?? "" }]),
  ));
  const valid = title.trim() && recipients.every(({ id, role }) => {
    const { name, email } = assignments[id];
    return (role === "CC" && !name.trim() && !email.trim()) ||
      (name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
  });
  const create = useMutation({
    mutationFn: async () => {
      const input = {
        title: title.trim(), expectedConfigurationVersion: template.configurationVersion,
        recipientAssignments: recipients.flatMap(({ id }) => {
          const { name, email, contactId } = assignments[id];
          return name.trim() || email.trim()
            ? [{ templateRecipientId: id, name: name.trim(), email: email.trim().toLowerCase(), contactId }]
            : [];
        }),
      };
      const bytes = new TextEncoder().encode(JSON.stringify(input));
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const slot = `zep:template:${template.id}:${Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
      if (attempted.current?.fingerprint !== slot) {
        let key = crypto.randomUUID();
        try {
          const previous = sessionStorage.getItem(slot);
          if (previous) key = previous as typeof key;
          else sessionStorage.setItem(slot, key);
        } catch {
          // The in-memory key still covers retries while this dialog is open.
        }
        attempted.current = { fingerprint: slot, key };
      }
      const result = await templateService.createEnvelopeFromTemplate(template.id, input, attempted.current.key);
      try { sessionStorage.removeItem(slot); } catch { /* Storage may be disabled. */ }
      return result;
    },
    onSuccess: ({ envelopeId }) => {
      void client.invalidateQueries({ queryKey: ["envelopes"] });
      onCreated(envelopeId);
    },
    onError: () => { locked.current = false; setPending(false); },
  });
  const pending = create.isPending || create.isSuccess;
  return (
    <form className="min-w-0 space-y-4" onSubmit={(event) => {
      event.preventDefault();
      if (!valid || offline || locked.current) return;
      locked.current = true;
      setPending(true);
      create.mutate();
    }}>
      <p className="text-sm text-muted-foreground wrap-anywhere">{template.name}</p>
      <label className="grid gap-1.5 text-sm font-medium"><span>Envelope title<RequiredMark /></span>
        <Input icon={FileText} required maxLength={255} value={title} disabled={pending} onChange={(event) => setTitle(event.target.value)} />
      </label>
      {recipients.map((recipient) => {
        const { id, role, roleName, signingOrder } = recipient;
        const value = assignments[id];
        const ignored = role === "CC" && !value.name.trim() && !value.email.trim();
        const update = (patch: Partial<Assignment>) => setAssignments((current) => ({
          ...current, [id]: { ...current[id], ...patch },
        }));
        return (
          <fieldset className="min-w-0 space-y-3 rounded-xl border p-3" key={id} disabled={pending}>
            <legend className="px-1 text-sm font-semibold">
              <span className="inline-flex items-center gap-2"><RecipientDot recipient={recipient} />{roleName}</span>
            </legend>
            <p className="text-xs text-muted-foreground">{role}{role === "CC" ? " · Optional" :
              template.signingMode === "SEQUENTIAL" ? ` · Signing order ${signingOrder}` : " · Parallel"}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm"><span>Full name{!ignored && <RequiredMark />}</span><Input icon={UserRound} value={value.name} required={!ignored} maxLength={200}
                onChange={(event) => update({ name: event.target.value, contactId: event.target.value ? value.contactId : undefined })} /></label>
              <label className="grid gap-1.5 text-sm"><span>Email{!ignored && <RequiredMark />}</span><Input icon={Mail} type="email" value={value.email} required={!ignored} maxLength={254}
                onChange={(event) => update({ email: event.target.value, contactId: event.target.value ? value.contactId : undefined })} /></label>
            </div>
            {value.contactId && <Button type="button" variant="ghost" size="sm" onClick={() => update({ contactId: undefined })}>Use details without linking contact</Button>}
            <ContactPicker name={value.name} email={value.email} disabled={pending || Boolean(value.contactId)}
              onSelect={(contact) => update({ contactId: contact.id, name: contactName(contact), email: contact.email })} />
          </fieldset>
        );
      })}
      {offline && <p role="status" className="text-sm text-warning">Reconnect to create the draft.</p>}
      {create.isError && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
        {getErrorMessage(create.error)}
      </p>}
      <DialogFooter>
        <Button variant="outline" type="button" disabled={pending} onClick={onBack}>{backLabel}</Button>
        <Button type="submit" disabled={!valid || offline || pending}>
          {pending ? "Creating draft…" : "Continue to preparation"}
        </Button>
      </DialogFooter>
    </form>
  );
}
