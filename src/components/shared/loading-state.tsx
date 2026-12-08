import { IndeterminateProgress } from "@/components/shared/progress-indicators";

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return <IndeterminateProgress label={label} />;
}
