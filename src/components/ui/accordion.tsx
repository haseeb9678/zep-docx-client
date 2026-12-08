"use client";

import * as Primitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const Accordion = Primitive.Root;
export const AccordionItem = Primitive.Item;

export function AccordionTrigger({ children, className, ...props }: React.ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Header>
    <Primitive.Trigger {...props} className={cn("group flex min-h-14 w-full items-center justify-between gap-4 px-4 text-left text-sm font-semibold sm:px-5", className)}>
      {children}<ChevronDown size={16} aria-hidden="true" className="shrink-0 opacity-65 transition-transform duration-200 group-data-[state=open]:rotate-180" />
    </Primitive.Trigger>
  </Primitive.Header>;
}

export function AccordionContent({ children, className, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content {...props} className="accordion-motion overflow-hidden">
    <div className={cn("px-4 pb-4 text-sm leading-6 text-muted-foreground sm:px-5", className)}>{children}</div>
  </Primitive.Content>;
}
