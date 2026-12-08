import { PreparationWorkspace } from "@/features/fields/preparation-workspace";

export default async function PrepareEnvelopePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const [{ id }, { view }] = await Promise.all([params, searchParams]);
  return <PreparationWorkspace envelopeId={id} initialView={view === "live" ? "LIVE" : "PREPARE"} />;
}

