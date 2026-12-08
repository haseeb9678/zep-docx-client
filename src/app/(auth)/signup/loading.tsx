import { AuthPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function Loading() {
  return <AuthPageSkeleton mode="signup" label="Loading account registration" fieldCount={5} />;
}
