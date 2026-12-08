import { AuthPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function Loading() {
  return <AuthPageSkeleton mode="recovery" label="Loading password recovery" fieldCount={1} />;
}
