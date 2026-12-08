import { AuthPageSkeleton } from "@/components/shared/page-loading-skeletons";

export default function Loading() {
  return <AuthPageSkeleton label="Loading account registration" fieldCount={5} />;
}
