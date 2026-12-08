import { AuthPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function Loading() {
  return <AuthPageSkeleton mode="login" label="Loading sign in" fieldCount={2} />;
}
