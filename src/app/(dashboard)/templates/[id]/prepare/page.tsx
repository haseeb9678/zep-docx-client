import { PreparationWorkspace } from "@/features/fields/preparation-workspace";

export default async function TemplatePreparePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PreparationWorkspace templateId={id} />;
}
