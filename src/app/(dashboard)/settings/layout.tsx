import type { ReactNode } from "react";
import { PageHeading } from "@/components/shared/page-heading";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return <div className="min-w-0 max-w-5xl">
    <PageHeading title="Account settings" description="Manage your profile and how you sign in." />
    {children}
  </div>;
}
