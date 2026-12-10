import { WorkflowStepper } from "@/components/shared/workflow-stepper";

const templateSteps = ["Template details", "Upload PDF", "Recipient placeholders", "Prepare document", "Review and save"];
const conversionSteps = ["Assign recipients", "Prepare envelope", "Review and send"];

export function TemplateSteps({ step, conversion = false }: { step: number; conversion?: boolean }) {
  return <WorkflowStepper labels={conversion ? conversionSteps : templateSteps} activeIndex={step - 1}
    label={conversion ? "Use template progress" : "Template setup progress"} />;
}
