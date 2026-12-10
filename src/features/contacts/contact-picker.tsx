"use client";

import { Search } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/shared/skeleton";
import { showErrorToast } from "@/lib/toast-notifications";
import { toast } from "sonner";
import { contactName, contactQueryKey, contactService, type Contact } from "./contact-service";
import { useContactSearch } from "./use-contact-search";

export function ContactPicker({ name, email, onSelect, disabled }: {
  name: string;
  email: string;
  onSelect: (contact: Contact) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(-1);
  const query = useContactSearch(search, "NAME", 8, open);
  const items = query.isDebouncing ? [] : query.items;
  const selected = items[active];
  const select = (contact: Contact) => {
    onSelect(contact);
    setOpen(false);
    setSearch("");
    setActive(-1);
  };
  const save = useMutation({
    mutationFn: () => {
      const [firstName, ...remaining] = name.trim().split(/\s+/);
      return contactService.create({ firstName, lastName: remaining.join(" ") || null, email });
    },
    onSuccess: async (contact) => {
      select(contact);
      toast.success("Contact saved.");
      await client.invalidateQueries({ queryKey: contactQueryKey });
    },
    onError: showErrorToast,
  });

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!items.length) return;
      const next = (active + (event.key === "ArrowDown" ? 1 : active < 0 ? 0 : -1) + items.length) % items.length;
      setActive(next);
      document.getElementById(`${id}-${items[next].id}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && selected) {
      event.preventDefault();
      select(selected);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>
          {open ? "Close contact search" : "Find a contact"}
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled || save.isPending || !name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())}
          onClick={() => save.mutate()}>{save.isPending ? "Saving contact…" : "Save as contact"}</Button>
      </div>
      {open && (
        <div className="space-y-2 rounded-xl border bg-card p-3">
          <Input icon={Search} role="combobox" autoFocus aria-label="Search contacts" aria-autocomplete="list" aria-expanded="true"
            aria-controls={`${id}-results`} aria-activedescendant={selected ? `${id}-${selected.id}` : undefined}
            placeholder="Name, email or company" maxLength={100} value={search}
            onChange={(event) => { setSearch(event.target.value); setActive(-1); }} onKeyDown={handleKey} />
          {(query.isLoading || query.isDebouncing) && <Skeleton className="h-12" />}
          {query.isError && <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>Retry contact search</Button>}
          {!query.isLoading && !query.isDebouncing && !query.isError && !items.length &&
            <p className="text-sm text-muted-foreground">No matching contacts.</p>}
          <div id={`${id}-results`} role="listbox" aria-label="Contacts" className="max-h-52 overflow-auto">
            {items.map((contact, index) => (
              <div key={contact.id} id={`${id}-${contact.id}`} role="option" aria-selected={index === active}
                className={`cursor-pointer rounded-md px-2 py-2 text-sm hover:bg-accent ${index === active ? "bg-accent" : ""}`}
                onMouseDown={(event) => event.preventDefault()} onClick={() => select(contact)}>
                <span className="block break-words font-medium">{contactName(contact)}</span>
                <span className="block break-words text-xs text-muted-foreground">{[contact.email, contact.company].filter(Boolean).join(" · ")}</span>
              </div>
            ))}
          </div>
          {query.hasNextPage && !query.isDebouncing && <Button type="button" size="sm" variant="ghost"
            disabled={query.isFetching} onClick={() => void query.fetchNextPage()}>More contacts</Button>}
        </div>
      )}
    </div>
  );
}
