"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldAdornment } from "@/components/ui/field-adornment";
import { Input } from "@/components/ui/input";

const links = [
  ["New document", "/envelopes/new"],
  ["Draft documents", "/envelopes?status=DRAFT"],
  ["Awaiting signatures", "/envelopes?status=awaiting"],
  ["Completed documents", "/envelopes?status=COMPLETED"],
  ["Create template", "/templates?create=1"],
  ["Active sessions", "/settings/sessions"],
];

export function WorkspaceSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    function keyboardShortcut(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setOpen((visible) => !visible);
    }
    window.addEventListener("keydown", keyboardShortcut);
    return () => window.removeEventListener("keydown", keyboardShortcut);
  }, []);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button size="sm" variant="ghost" aria-label="Search workspace" aria-keyshortcuts="Control+K Meta+K"><Search size={17} /><span className="hidden md:inline">Search</span><kbd className="hidden rounded border px-1.5 py-0.5 font-mono text-xs text-muted-foreground lg:inline">Ctrl K</kbd></Button></DialogTrigger>
    <DialogContent>
      <DialogHeader><DialogTitle>Search workspace</DialogTitle><DialogDescription>Find a document by title or open a workspace page.</DialogDescription></DialogHeader>
      <form className="flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (!search.trim()) return;
        router.push("/envelopes?search=" + encodeURIComponent(search.trim()));
        setOpen(false);
      }}>
        <FieldAdornment icon={Search} className="min-w-[min(100%,140px)] flex-1">
          <Input type="search" aria-label="Document title" placeholder="Document title" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} />
        </FieldAdornment>
        <Button type="submit" disabled={!search.trim()}>Search</Button>
      </form>
      <ul className="grid gap-1 text-sm sm:grid-cols-2">{links.map(([label, href]) => <li key={href}><Link href={href} prefetch={false} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2.5 hover:bg-accent">{label}</Link></li>)}</ul>
    </DialogContent>
  </Dialog>;
}
