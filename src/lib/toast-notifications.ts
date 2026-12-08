import { toast } from "sonner";
import { getErrorMessage } from "@/lib/graphql-client";

export function showErrorToast(error: unknown) {
  const message = typeof error === "string" ? error : getErrorMessage(error);
  toast.error(message, { id: `error:${message}` });
}
