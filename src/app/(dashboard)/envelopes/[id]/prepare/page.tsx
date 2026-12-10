import { PreparationWorkspace } from "@/features/fields/preparation-workspace";

export default async function PrepareEnvelopePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string; fromTemplate?: string }>;
}) {
  const [{ id }, { view, fromTemplate }] = await Promise.all([params, searchParams]);
  return <PreparationWorkspace envelopeId={id} fromTemplate={fromTemplate === "1"} initialView={view === "live" ? "LIVE" : "PREPARE"} />;
}

