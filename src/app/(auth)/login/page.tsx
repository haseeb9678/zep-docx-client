import { GuestGate } from "@/components/layouts/guest-gate";
import { LoginForm } from "@/features/auth/auth-forms";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const rawNext = (await searchParams).next;
  const next = typeof rawNext === "string" ? rawNext : null;
  const redirectTo = next && /^\/(?![\/\\])/.test(next) && !/[\t\n\r\\]/.test(next) ? next : "/dashboard";
  return <GuestGate redirectTo={redirectTo}><LoginForm /></GuestGate>;
}
