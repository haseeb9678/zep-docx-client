import { AuthPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function Loading() {
  return <AuthPageSkeleton mode="recovery" label="Loading email verification" fieldCount={1} />;
}
