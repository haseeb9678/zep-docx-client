import { TemplateWizard } from "@/features/templates/template-wizard";

export default async function TemplatePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const [{ id }, { step }] = await Promise.all([params, searchParams]);
  const activeStep = step === "upload" ? "upload"
    : step === "placeholders" || step === "2" ? "placeholders"
    : step === "review" || step === "4" ? "review"
    : "details";
  return <TemplateWizard key={`${id}:${activeStep}`} id={id} step={activeStep} />;
}
