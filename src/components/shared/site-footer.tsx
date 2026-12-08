"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Brand } from "@/components/shared/brand";

const subscribeToYear = () => () => {};
const getCurrentYear = () => String(new Date().getUTCFullYear());
const getServerYear = () => "";

const groups = [
  ["Product", [["Features", "/#features"], ["Document editor", "/#demo"], ["Templates", "/#templates"], ["Security", "/#security"]]],
  ["Solutions", [["Human resources", "/#solutions"], ["Legal and sales", "/#solutions"], ["Business operations", "/#solutions"]]],
  ["Developers", [["REST API", "/developers"], ["GraphQL API", "/developers#graphql"], ["Integration examples", "/#developers"]]],
  ["Resources", [["FAQ", "/#faq"], ["Compare products", "/#comparison"], ["Accessibility", "/accessibility"]]],
] as const;

export function SiteFooter() {
  const year = useSyncExternalStore(subscribeToYear, getCurrentYear, getServerYear);

  return <footer className="site-footer text-white">
    <div className="site-width grid gap-7 py-12 sm:grid-cols-2 lg:grid-cols-[1.45fr_repeat(4,1fr)]">
      <div className="sm:col-span-2 lg:col-span-1">
        <Brand light />
        <p className="mt-4 max-w-64 text-sm leading-6 text-slate-300">Prepare agreements, collect signatures and keep a clear record of every step.</p>
      </div>
      {groups.map(([name, links]) => <details key={name} open className="footer-group border-b border-white/15 pb-3 lg:border-0">
        <summary className="cursor-pointer text-sm font-semibold">{name}</summary>
        <ul className="mt-3 space-y-2.5 text-sm text-slate-300">{links.map(([label, href]) => <li key={label}><Link href={href} className="hover:text-white hover:underline">{label}</Link></li>)}</ul>
      </details>)}
    </div>
    <div className="border-t border-white/15"><div className="site-width flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-slate-300">
      <span>© {year ?? ""} Zep docx</span>
      <Link href="/login" className="hover:text-white hover:underline">Sign in to your workspace</Link>
    </div></div>
  </footer>;
}

