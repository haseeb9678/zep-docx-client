"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, UsersRound } from "lucide-react";
import { BriefcaseBusiness, Building2, Mail, Phone, StickyNote, UserRound } from "lucide-react";
import { FieldAdornment } from "@/components/ui/field-adornment";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { contactName, contactQueryKey, contactService, type Contact, type ContactInput, type ContactSort } from "@/features/contacts/contact-service";
import { useContactSearch } from "@/features/contacts/use-contact-search";
import { showErrorToast } from "@/lib/toast-notifications";

export default function ContactsPage() {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ContactSort>("NAME");
  const [edit, setEdit] = useState<Contact | "new" | null>(null);
  const [remove, setRemove] = useState<Contact | null>(null);
  const query = useContactSearch(search, sort, 20);
  const refresh = () => client.invalidateQueries({ queryKey: contactQueryKey });
  const deletion = useMutation({
    mutationFn: contactService.remove,
    onSuccess: async () => { setRemove(null); await refresh(); },
    onError: showErrorToast,
  });

  return (
    <>
      <PageHeading title="Contacts" description="Save people you regularly send documents to."
        action={<Button onClick={() => setEdit("new")}><Plus size={16} /> Add contact</Button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input type="search" aria-label="Search contacts" placeholder="Search name, email or company" className="w-full sm:max-w-80"
          value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        <select className="rounded-xl border bg-background px-3 text-sm" aria-label="Sort contacts"
          value={sort} onChange={(event) => setSort(event.target.value as ContactSort)}>
          <option value="NAME">First name</option><option value="RECENT">Recently updated</option>
        </select>
      </div>
      {(query.isLoading || query.isDebouncing) && <Skeleton className="h-44 rounded-2xl" />}
      {query.isError && <div className="space-y-2"><p role="alert">Could not load contacts.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>Retry</Button></div>}
      {query.isSuccess && !query.isDebouncing && !query.items.length &&
        <EmptyState icon={UsersRound} title={search ? "No matching contacts" : "No contacts yet"}
          description={search ? "Try a different name, email or company." : "Add a contact to reuse their details when setting up recipients."} />}
      {!query.isDebouncing && query.items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <table className="block w-full text-sm sm:table">
            <thead className="hidden border-b bg-muted/40 text-left sm:table-header-group">
              <tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Company</th><th className="p-4"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="block divide-y sm:table-row-group">
              {query.items.map((contact) => (
                <tr key={contact.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 px-4 py-3 sm:table-row">
                  <td className="font-medium sm:p-4">
                    <div className="flex items-center gap-2">
                      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-muted uppercase">{contact.firstName[0]}{contact.lastName?.[0]}</span>
                      <span className="break-words">{contactName(contact)}</span>
                    </div>
                  </td>
                  <td className="col-start-1 break-all text-muted-foreground sm:p-4">{contact.email}</td>
                  <td className="col-start-1 break-words text-muted-foreground sm:p-4">{contact.company}</td>
                  <td className="col-start-2 row-start-1 whitespace-nowrap sm:p-4 sm:text-right">
                    <Button size="icon" variant="ghost" aria-label={`Edit ${contactName(contact)}`} onClick={() => setEdit(contact)}><Pencil size={15} /></Button>
                    <Button size="icon" variant="ghost" aria-label={`Delete ${contactName(contact)}`} onClick={() => setRemove(contact)}><Trash2 size={15} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {query.hasNextPage && !query.isDebouncing && <Button className="mt-4" variant="outline" disabled={query.isFetching}
        onClick={() => void query.fetchNextPage()}>{query.isFetchingNextPage ? "Loading…" : "Load more contacts"}</Button>}
      {edit && <ContactDialog contact={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
      <Dialog open={Boolean(remove)} onOpenChange={(open) => { if (!open && !deletion.isPending) setRemove(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete contact?</DialogTitle>
            <DialogDescription>{remove && contactName(remove)} will be removed from your address book. Existing envelopes retain their recipient details.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deletion.isPending} onClick={() => setRemove(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!remove || deletion.isPending} onClick={() => { if (remove) deletion.mutate(remove.id); }}>Delete contact</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const inputs = [
  { key: "firstName", icon: UserRound, label: "First name", max: 100, required: true },
  { key: "lastName", icon: UserRound, label: "Last name", max: 100 },
  { key: "email", icon: Mail, label: "Email", max: 254, required: true, type: "email" },
  { key: "phone", icon: Phone, label: "Phone", max: 50, type: "tel" },
  { key: "company", icon: Building2, label: "Company", max: 200 },
  { key: "jobTitle", icon: BriefcaseBusiness, label: "Job title", max: 200 },
] as const;

function ContactDialog({ contact, onClose }: { contact?: Contact; onClose: () => void }) {
  const client = useQueryClient();
  const [data, setData] = useState<ContactInput>(() => ({
    firstName: contact?.firstName ?? "", lastName: contact?.lastName ?? null, email: contact?.email ?? "",
    phone: contact?.phone ?? null, company: contact?.company ?? null, jobTitle: contact?.jobTitle ?? null, notes: contact?.notes ?? null,
  }));
  const save = useMutation({
    mutationFn: () => contact ? contactService.update(contact.id, data) : contactService.create(data),
    onSuccess: async () => { onClose(); await client.invalidateQueries({ queryKey: contactQueryKey }); },
    onError: showErrorToast,
  });
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{contact ? "Edit contact" : "Add contact"}</DialogTitle>
          <DialogDescription>First name and email are required.</DialogDescription></DialogHeader>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); if (!save.isPending) save.mutate(); }}>
          {inputs.map((field) => (
            <label key={field.key} className="grid gap-1.5 text-sm font-medium">
              <span>{field.label}{"required" in field && <RequiredMark />}</span>
              <Input icon={field.icon} type={"type" in field ? field.type : "text"} required={"required" in field} maxLength={field.max}
                value={data[field.key] ?? ""} onChange={(event) => setData({ ...data, [field.key]: event.target.value })} />
            </label>
          ))}
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Notes
            <FieldAdornment icon={StickyNote} multiline>
              <textarea className="min-h-20 rounded-xl border bg-background px-3 py-2.5" maxLength={4000} value={data.notes ?? ""}
                onChange={(event) => setData({ ...data, notes: event.target.value })} />
            </FieldAdornment>
          </label>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={save.isPending || !data.firstName.trim() || !data.email.trim()}>Save contact</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
