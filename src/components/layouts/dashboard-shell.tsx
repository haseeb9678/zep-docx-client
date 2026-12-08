"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Contact, FileStack, LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings, Shapes } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";
import { showErrorToast } from "@/lib/toast-notifications";
import { ProtectedGate } from "@/components/layouts/protected-gate";
import { WorkspaceSearch } from "@/components/layouts/workspace-search";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { authService } from "@/features/auth/auth-service";
import { useCurrentUser } from "@/features/users/user-hooks";
import { useAuthStore } from "@/stores/auth-store";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { setSidebarCollapsed, subscribeSidebarPreference, useSidebarCollapsed } from "@/stores/sidebar-preference";

type WorkspaceSection = {
  href: string;
  label: string;
  icon: typeof FileStack;
  links?: { label: string; href: string; status?: string }[];
};

const navigation: WorkspaceSection[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/envelopes", label: "Documents", icon: FileStack, links: [
    { label: "All documents", href: "/envelopes", status: "" },
    { label: "Drafts", href: "/envelopes?status=DRAFT", status: "DRAFT" },
    { label: "Awaiting signatures", href: "/envelopes?status=awaiting", status: "awaiting" },
    { label: "Completed", href: "/envelopes?status=COMPLETED", status: "COMPLETED" },
  ] },
  { href: "/templates", label: "Templates", icon: Shapes },
  { href: "/contacts", label: "Contacts", icon: Contact },
  { href: "/settings", label: "Settings", icon: Settings, links: [
    { label: "Profile", href: "/settings/profile" },
    { label: "Security", href: "/settings/security" },
    { label: "Active sessions", href: "/settings/sessions" },
    { label: "Linked accounts", href: "/settings/identities" },
  ] },
];

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function isPathActive(pathname: string, href: string): boolean {
  const normalizedPathname = normalizePathname(pathname);
  const normalizedHref = normalizePathname(href);
  return normalizedPathname === normalizedHref || normalizedPathname.startsWith(`${normalizedHref}/`);
}

function Navigation({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return <Suspense fallback={<div className="h-16 border-b" />}><WorkspaceNavigation collapsed={collapsed} onNavigate={onNavigate} /></Suspense>;
}

function WorkspaceNavigation({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const normalizedPathname = normalizePathname(pathname);
  const activeGroup = navigation.find(({ href, links }) => links && isPathActive(normalizedPathname, href))?.href;
  const activeStatus = params.get("status") ?? "";
  return (
    <>
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-foreground/10 px-4">
        <Brand href="/dashboard" compact={collapsed} />
      </div>
      <div className="px-3 pb-5 pt-4">
        <Button
          asChild
          className={`gradient-action ${collapsed ? "mx-auto size-10" : "w-full justify-center gap-2"}`}
          size={collapsed ? "icon" : "sm"}
        >
          <Link href="/envelopes/new" prefetch={false} onClick={onNavigate} aria-label="New document" title={collapsed ? "New document" : undefined}>
            <Plus size={16} />{!collapsed && "New document"}
          </Link>
        </Button>
      </div>
      <nav className="min-h-0 overflow-y-auto px-3 pb-5" aria-label="Workspace navigation">
        {!collapsed && <p className="px-3 pb-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Workspace</p>}
        <Accordion key={activeGroup ?? ""} type="multiple" defaultValue={activeGroup ? [activeGroup] : []} className="space-y-1">
        {navigation.map(({ href, label, icon: Icon, links }) => {
          const active = isPathActive(normalizedPathname, href);
          const rowStyle = `group flex h-10 items-center gap-3 rounded-xl text-sm font-normal text-sidebar-foreground outline-offset-[-3px] transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${active ? "bg-sidebar-accent text-primary" : ""} ${collapsed ? "justify-center" : "px-3"}`;
          const icon = <Icon size={18} strokeWidth={1.8} aria-hidden="true" className={`transition-colors group-hover:text-primary ${active ? "text-primary" : "text-muted-foreground"}`} />;
          const activeIndex = links?.findIndex((link) => link.status === undefined
            ? isPathActive(normalizedPathname, link.href)
            : normalizedPathname === normalizePathname(href) && link.status === activeStatus) ?? -1;
          if (links && collapsed) {
            return <DropdownMenu key={href}>
              <DropdownMenuTrigger asChild><button type="button" aria-label={label} title={label} className={`${rowStyle} w-full`}>{icon}</button></DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" sideOffset={10}>{links.map((link, index) => (
                <DropdownMenuItem key={link.href} asChild><Link href={link.href} prefetch={false} aria-current={index === activeIndex ? "page" : undefined} className="font-normal aria-[current=page]:text-primary">{link.label}</Link></DropdownMenuItem>
              ))}</DropdownMenuContent>
            </DropdownMenu>;
          }
          if (links) {
            return <AccordionItem key={href} value={href}>
              <AccordionTrigger className={`${rowStyle} min-h-10 gap-3 py-0 sm:px-3`}>{icon}<span className="flex-1 font-normal">{label}</span></AccordionTrigger>
              <AccordionContent className="px-0 pt-1 pb-1 sm:px-0">
                <ul className="workspace-subnav ml-5">
                  {links.map((link, index) => {
                    const current = index === activeIndex;
                    return <li key={link.href} data-progress={current ? "current" : index < activeIndex ? "passed" : undefined}>
                      <Link href={link.href} prefetch={false} aria-current={current ? "page" : undefined} onClick={onNavigate} className="flex min-h-9 items-center rounded-md py-1 pr-2 pl-4 text-xs font-normal text-muted-foreground transition-colors hover:text-sidebar-foreground aria-[current=page]:text-primary">{link.label}</Link>
                    </li>;
                  })}
                </ul>
              </AccordionContent>
            </AccordionItem>;
          }
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? label : undefined}
              title={collapsed ? label : undefined}
              className={`${rowStyle} aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-primary`}
            >
              {icon}
              {!collapsed && label}
            </Link>
          );
        })}
        </Accordion>
      </nav>
    </>
  );
}

function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { data: user } = useCurrentUser();
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const queryClient = useQueryClient();
  const router = useRouter();

  const signOut = async () => {
    try {
      await authService.logout();
    } catch {
      showErrorToast("Your local session was cleared. The server could not confirm sign-out.");
    } finally {
      clearAuth();
      queryClient.clear();
      router.replace("/login");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={`h-11 w-full gap-2 rounded-xl px-2 transition-colors hover:bg-sidebar-accent ${compact ? "justify-center" : "justify-start"}`} aria-label="Account menu">
          <UserAvatar firstName={user?.firstName} lastName={user?.lastName} avatarUrl={user?.avatarUrl} className="size-7" />
          {!compact && (
            <>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm font-semibold">{user ? [user.firstName, user.lastName].filter(Boolean).join(" ") : "Your account"}</span>
                {user && <span className="block truncate text-xs text-muted-foreground">{user.email}</span>}
              </span>
              <ChevronDown size={14} className="text-muted-foreground" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuItem asChild>
          <Link href="/settings"><Settings size={15} /> Account settings</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()} className="text-destructive focus:text-destructive">
          <LogOut size={15} /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConnectionNotice() {
  const browserOnline = useConnectivityStore((state) => state.browserOnline);
  const backendReachable = useConnectivityStore((state) => state.backendReachable);
  if (browserOnline && backendReachable !== false) return null;
  return (
    <p className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-sm text-warning" role="status">
      {browserOnline ? "Server connection unavailable. Changes are paused." : "You’re offline. Changes are paused."}
    </p>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(subscribeSidebarPreference, useSidebarCollapsed(), () => false);
  const pathname = usePathname();
  const isEditor = /^\/envelopes\/[^/]+\/prepare\/?$/.test(pathname);
  const isDocumentList = pathname === "/envelopes";
  const section = navigation.find(({ href }) => pathname === href || pathname.startsWith(href + "/"))?.label ?? "Workspace";
  const PanelIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <ProtectedGate>
      {isEditor ? (
        <main id="main-content" className="min-h-dvh min-w-0 bg-muted">
          <ConnectionNotice />
          {children}
        </main>
      ) : (
        <div className={`workspace-layout min-h-dvh bg-background lg:grid ${isDocumentList ? "document-list-layout" : ""} ${collapsed ? "lg:grid-cols-[76px_minmax(0,1fr)]" : "lg:grid-cols-[236px_minmax(0,1fr)]"}`}>
          <aside id="workspace-sidebar" className="sticky top-0 hidden h-dvh min-h-0 flex-col overflow-hidden border-r border-border/80 bg-sidebar lg:flex">
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <Navigation collapsed={collapsed} />
            </div>
            <div className="shrink-0 border-t border-border/80 bg-sidebar p-3"><AccountMenu compact={collapsed} /></div>
          </aside>
          <div className="workspace-content min-w-0">
            <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/80 bg-card/90 px-4 backdrop-blur-xl sm:px-7">
              <div className="flex items-center gap-3">
                <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
                  <DialogTrigger asChild>
                    <Button className="size-9 lg:hidden" size="icon" variant="ghost" aria-label="Open workspace navigation"><Menu size={18} /></Button>
                  </DialogTrigger>
                  <DialogContent className="inset-y-0 left-0 top-0 flex h-dvh max-h-none w-[min(86vw,288px)] translate-x-0 translate-y-0 flex-col rounded-none border-y-0 border-l-0 border-r border-border/80 bg-sidebar p-0 lg:hidden">
                    <DialogTitle className="sr-only">Workspace navigation</DialogTitle>
                    <DialogDescription className="sr-only">Open a workspace page.</DialogDescription>
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                      <Navigation collapsed={false} onNavigate={() => setMobileOpen(false)} />
                    </div>
                  </DialogContent>
                </Dialog>
                <Button className="hidden size-9 lg:inline-flex" size="icon" variant="ghost"
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-controls="workspace-sidebar"
                  aria-expanded={!collapsed}
                  onClick={() => setSidebarCollapsed(!collapsed)}>
                  <PanelIcon size={18} />
                </Button>
                <span className="text-sm font-semibold">{section}</span>
              </div>
              <div className="flex items-center gap-1">
                <WorkspaceSearch />
                <ThemeToggle />
                <AccountMenu compact />
              </div>
            </header>
            <ConnectionNotice />
            <main id="main-content" className="surface-enter mr-auto w-full max-w-[1920px] px-4 py-7 sm:px-7 sm:py-10 lg:px-8 2xl:px-10">
              {children}
            </main>
          </div>
        </div>
      )}
    </ProtectedGate>
  );
}

