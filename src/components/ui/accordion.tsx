"use client";
import * as Primitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
export const Accordion = Primitive.Root;
export const AccordionItem = Primitive.Item;
export function AccordionTrigger({ children, ...props }: React.ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Header>
    <Primitive.Trigger {...props} className="group flex min-h-14 w-full items-center justify-between gap-4 px-4 text-left text-sm font-semibold sm:px-5">
      {children}<ChevronDown size={17} aria-hidden="true" className="shrink-0 text-muted-foreground transition group-data-[state=open]:rotate-180" />
    </Primitive.Trigger>
  </Primitive.Header>;
}
export function AccordionContent({ children, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content {...props} className="overflow-hidden px-4 pb-4 text-sm leading-6 text-muted-foreground sm:px-5">{children}</Primitive.Content>;
}

