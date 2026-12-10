import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VerifiedPdfCard({ name, pageCount, disabled, onChange }: {
  name: string;
  pageCount: number | null;
  disabled?: boolean;
  onChange?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-accent/40 p-4">
      <FileUp size={20} className="shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold">{name}</p>
        <p className="text-xs text-muted-foreground">
          Verified PDF{pageCount ? ` · ${pageCount} ${pageCount === 1 ? "page" : "pages"}` : ""}
        </p>
      </div>
      {onChange && <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={onChange}>Change file</Button>}
    </div>
  );
}
