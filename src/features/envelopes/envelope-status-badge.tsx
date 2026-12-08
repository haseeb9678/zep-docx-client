import { Ban, Check, Clock3, FileCheck2, FileText, PenLine, Send, X } from "lucide-react";
import type { EnvelopeStatus } from "@/types/api";

const states = {
  DRAFT: { label: "Draft", icon: FileText },
  SENT: { label: "Sent", icon: Send },
  IN_PROGRESS: { label: "In progress", icon: PenLine },
  FINALIZING: { label: "Finalizing", icon: FileCheck2 },
  COMPLETED: { label: "Completed", icon: Check },
  DECLINED: { label: "Declined", icon: X },
  VOIDED: { label: "Voided", icon: Ban },
  EXPIRED: { label: "Expired", icon: Clock3 },
} satisfies Record<EnvelopeStatus, { label: string; icon: typeof FileText }>;

export const envelopeStatusLabels = (Object.keys(states) as EnvelopeStatus[]).map((value) => ({ value, label: states[value].label }));

export function EnvelopeStatusBadge({ status }: { status: EnvelopeStatus }) {
  const { label, icon: Icon } = states[status];
  return (
    <span data-envelope-status={status} className="envelope-status inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold">
      <Icon size={13} strokeWidth={2.3} aria-hidden />
      {label}
    </span>
  );
}
