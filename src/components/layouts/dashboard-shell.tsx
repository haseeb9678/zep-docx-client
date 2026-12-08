"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, FileStack, LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Plus, Settings, Shapes } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { showErrorToast } from "@/lib/toast-notifications";
import { ProtectedGate } from "@/components/layouts/protected-gate";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { authService } from "@/features/auth/auth-service";
import { useCurrentUser } from "@/features/users/user-hooks";
import { useAuthStore } from "@/stores/auth-store";
import { useConnectivityStore } from "@/stores/connectivity-store";
import { setSidebarCollapsed, subscribeSidebarPreference, useSidebarCollapsed } from "@/stores/sidebar-preference";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/envelopes", label: "Documents", icon: FileStack },
  { href: "/templates", label: "Templates", icon: Shapes },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function Navigation({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      <div className="flex h-16 shrink-0 items-center bg-gradient-to-r from-blue-50/80 via-white to-white px-4 dark:from-slate-900 dark:via-blue-950/30 dark:to-slate-900">
        <Brand href="/dashboard" compact={collapsed} />
      </div>
      <div className="px-3 pb-7 pt-3">
        <Button
          asChild
          className={collapsed
            ? "mx-auto size-9"
            : "w-full bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100 text-slate-800 hover:from-blue-100 hover:to-sky-100 dark:from-slate-800 dark:via-blue-950 dark:to-slate-800 dark:text-blue-50"}
          size={collapsed ? "icon" : "sm"}
        >
          <Link href="/envelopes/new" prefetch={false} onClick={onNavigate} aria-label="New document" title={collapsed ? "New document" : undefined}>
            <Plus size={16} />{!collapsed && "New document"}
          </Link>
        </Button>
      </div>
      <nav className="space-y-1 px-3" aria-label="Workspace navigation">
        {!collapsed && <p className="px-3 pb-2 text-xs font-semibold text-muted-foreground">Workspace</p>}
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              prefetch={false}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? label : undefined}
              title={collapsed ? label : undefined}
              className={`flex h-10 items-center gap-3 rounded-lg text-sm font-medium outline-offset-[-3px] ${collapsed ? "justify-center" : "px-3"} ${active ? "bg-gradient-to-r from-blue-50 to-sky-100 text-slate-800 dark:from-slate-800 dark:to-blue-950 dark:text-blue-100" : "text-sidebar-foreground hover:bg-muted hover:text-foreground"}`}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              {!collapsed && label}
            </Link>
          );
        })}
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
        <Button variant="ghost" className={`h-10 w-full gap-2 px-1.5 ${compact ? "justify-center" : "justify-start"}`} aria-label="Account menu">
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
        <div className={`min-h-dvh bg-background lg:grid ${collapsed ? "lg:grid-cols-[76px_minmax(0,1fr)]" : "lg:grid-cols-[236px_minmax(0,1fr)]"}`}>
          <aside className="sticky top-0 hidden h-dvh min-h-0 flex-col border-r bg-sidebar lg:flex">
            <Navigation collapsed={collapsed} />
            <div className="mt-auto border-t p-3"><AccountMenu compact={collapsed} /></div>
          </aside>
          <div className="min-w-0">
            <header className="sticky backdrop-blur-sm top-0 z-20 flex h-16 items-center justify-between gap-3 border-b bg-gradient-to-r from-card via-blue-50/50 to-card px-4 dark:via-blue-950/20 sm:px-7">
              <div className="flex items-center gap-3">
                <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
                  <DialogTrigger asChild>
                    <Button className="size-9 lg:hidden" size="icon" variant="ghost" aria-label="Open workspace navigation"><Menu size={18} /></Button>
                  </DialogTrigger>
                  <DialogContent className="inset-y-0 left-0 top-0 flex h-dvh max-h-none w-[min(86vw,280px)] translate-x-0 translate-y-0 flex-col rounded-none border-y-0 border-l-0 bg-sidebar p-0 lg:hidden">
                    <DialogTitle className="sr-only">Workspace navigation</DialogTitle>
                    <DialogDescription className="sr-only">Open a workspace page.</DialogDescription>
                    <Navigation collapsed={false} onNavigate={() => setMobileOpen(false)} />
                  </DialogContent>
                </Dialog>
                <Button className="hidden size-9 lg:inline-flex" size="icon" variant="ghost"
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  onClick={() => setSidebarCollapsed(!collapsed)}>
                  <PanelIcon size={18} />
                </Button>
                <span className="text-sm font-semibold">{section}</span>
              </div>
              <div className="flex items-center gap-1">
                <AccessibilityControls />
                <ThemeToggle />
                <div className="lg:hidden"><AccountMenu compact /></div>
              </div>
            </header>
            <ConnectionNotice />
            <main id="main-content" className="mx-auto w-full max-w-[1400px] px-4 py-7 sm:px-7 sm:py-10 lg:px-10">
              {children}
            </main>
          </div>
        </div>
      )}
    </ProtectedGate>
  );
}

