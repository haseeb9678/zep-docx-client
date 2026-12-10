import Link from "next/link";
import { Ellipsis, Grid2X2, LayoutList, Table2, type LucideIcon } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { TemplateSummary } from "@/types/api";

const layouts = [
  { id: "cards", name: "Cards", icon: LayoutList },
  { id: "grid", name: "Grid", icon: Grid2X2 },
  { id: "table", name: "Table", icon: Table2 },
] as const;

export type TemplateLayout = (typeof layouts)[number]["id"];

export function TemplateLayoutPicker({ layout, onChange }: {
  layout: TemplateLayout;
  onChange: (layout: TemplateLayout) => void;
}) {
  return (
    <div role="group" aria-label="Template layout" className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border bg-muted/50 p-1">
      {layouts.map(({ id, name, icon: Icon }) => (
        <Button key={id} type="button" size="sm" variant={layout === id ? "outline" : "ghost"}
          aria-pressed={layout === id} onClick={() => onChange(id)} className="h-8 gap-1.5 px-2.5 text-xs sm:px-3">
          <Icon size={15} aria-hidden="true" /> {name}
        </Button>
      ))}
    </div>
  );
}

type ActionStyle = {
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  tone?: "primary" | "destructive";
};

export type TemplateAction = ActionStyle & (
  | { href: string }
  | { onSelect: () => void }
);

function ActionButton({ action, hideOnMobile }: { action: TemplateAction; hideOnMobile?: boolean }) {
  const { icon: Icon, label, tone, disabled } = action;
  const content = <>{Icon && <Icon size={14} aria-hidden="true" />}{label}</>;
  const variant = tone === "primary" ? "default" : "outline";
  const className = hideOnMobile ? "hidden px-2.5 text-xs sm:inline-flex" : undefined;
  if ("href" in action) return <Button asChild size="sm" variant={variant} className={className}><Link href={action.href}>{content}</Link></Button>;
  return (
    <Button type="button" size="sm" variant={variant} className={className} disabled={disabled} onClick={action.onSelect}>
      {content}
    </Button>
  );
}

function ActionMenu({ template, actions }: { template: TemplateSummary; actions: TemplateAction[] }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button type="button" size="icon" variant="outline" className="size-9 shrink-0" aria-label={`Actions for ${template.name}`}>
          <Ellipsis size={18} aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={12} className="w-48">
        {actions.map((action) => {
          const { icon: Icon, label, disabled, tone } = action;
          const content = <>{Icon && <Icon size={15} aria-hidden="true" />}{label}</>;
          if ("href" in action) return <DropdownMenuItem key={label} asChild><Link href={action.href}>{content}</Link></DropdownMenuItem>;
          return tone === "destructive" ? (
            <Fragment key={label}>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={disabled} onSelect={action.onSelect} className="text-destructive focus:text-destructive">{content}</DropdownMenuItem>
            </Fragment>
          ) : <DropdownMenuItem key={label} disabled={disabled} onSelect={action.onSelect}>{content}</DropdownMenuItem>;
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StatusBadge({ status }: { status: TemplateSummary["status"] }) {
  return <Badge tone={status === "ACTIVE" ? "success" : "muted"}>{status}</Badge>;
}

function TemplateMetadata({ template }: { template: TemplateSummary }) {
  return (
    <p className="text-xs text-muted-foreground">
      {template.recipientCount != null && `${template.recipientCount} ${template.recipientCount === 1 ? "placeholder" : "placeholders"} · `}
      Updated {new Date(template.updatedAt).toLocaleString()}
    </p>
  );
}

export function TemplateResults({ layout, templates, actionsFor, validationFor }: {
  layout: TemplateLayout;
  templates: TemplateSummary[];
  actionsFor: (template: TemplateSummary) => TemplateAction[];
  validationFor: (template: TemplateSummary) => ReactNode;
}) {
  if (layout === "table") {
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        <table aria-label="Templates" className="w-full table-fixed text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 sm:px-5">Template</th>
              <th scope="col" className="hidden w-28 px-3 py-3 sm:table-cell">Status</th>
              <th scope="col" className="hidden w-28 px-3 py-3 lg:table-cell">Placeholders</th>
              <th scope="col" className="hidden w-32 px-3 py-3 md:table-cell">Updated</th>
              <th scope="col" className="w-20 px-3 py-3 text-right sm:w-48 sm:px-5">Actions</th>
            </tr>
          </thead>
          {templates.map((template) => {
            const actions = actionsFor(template);
            const validation = validationFor(template);
            const updated = new Date(template.updatedAt);
            return (
              <tbody key={template.id} className="border-b last:border-b-0">
                <tr className="transition-colors hover:bg-muted/25">
                  <th scope="row" className="px-4 py-4 font-normal sm:px-5">
                    <Link className="block truncate font-semibold hover:underline" title={template.name} href={`/templates/${template.id}`}>
                      {template.name}
                    </Link>
                    <p className="mt-1 truncate text-xs text-muted-foreground" title={template.subject}>{template.subject}</p>
                    <div className="mt-2 space-y-1 md:hidden">
                      <div className="sm:hidden"><StatusBadge status={template.status} /></div>
                      <TemplateMetadata template={template} />
                    </div>
                    {template.recipientCount != null && (
                      <p className="mt-1 hidden text-xs text-muted-foreground md:block lg:hidden">
                        {template.recipientCount} {template.recipientCount === 1 ? "placeholder" : "placeholders"}
                      </p>
                    )}
                  </th>
                  <td className="hidden px-3 py-4 sm:table-cell"><StatusBadge status={template.status} /></td>
                  <td className="hidden px-3 py-4 text-muted-foreground lg:table-cell">{template.recipientCount ?? "—"}</td>
                  <td className="hidden px-3 py-4 text-xs text-muted-foreground md:table-cell">
                    <time dateTime={template.updatedAt} title={updated.toLocaleString()}>{updated.toLocaleDateString()}</time>
                  </td>
                  <td className="px-3 py-4 sm:px-5">
                    <div className="flex items-center justify-end gap-2">
                      <ActionButton action={actions[0]} hideOnMobile />
                      <ActionMenu template={template} actions={actions} />
                    </div>
                  </td>
                </tr>
                {validation && <tr><td colSpan={5} className="px-4 pb-4 sm:px-5">{validation}</td></tr>}
              </tbody>
            );
          })}
        </table>
      </div>
    );
  }

  const grid = layout === "grid";
  return (
    <div className={grid ? "grid gap-4 sm:grid-cols-2 2xl:grid-cols-3" : "grid gap-3"}>
      {templates.map((template) => {
        const actions = actionsFor(template);
        const validation = validationFor(template);
        return (
          <Card key={template.id} className={grid ? "flex min-w-0 flex-col" : undefined}>
            <CardHeader className={grid ? "flex-1 space-y-3 p-5" : "px-4 py-3.5 sm:px-5"}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 wrap-anywhere">
                  <CardTitle className="text-base">{template.name}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">{template.subject}</p>
                </div>
                <StatusBadge status={template.status} />
              </div>
              <TemplateMetadata template={template} />
            </CardHeader>
            {grid ? (
              <div className="flex items-center justify-between gap-2 border-t px-5 py-3">
                <ActionButton action={actions[0]} />
                <ActionMenu template={template} actions={actions} />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 border-t px-4 py-2.5 sm:px-5">
                {actions.map((action) => action.tone === "destructive" && "onSelect" in action ? (
                  <Button key={action.label} size="icon" type="button" variant="ghost" aria-label={`Delete ${template.name}`} onClick={action.onSelect}>
                    {action.icon && <action.icon size={15} className="text-destructive" aria-hidden="true" />}
                  </Button>
                ) : <ActionButton key={action.label} action={action} />)}
              </div>
            )}
            {validation && <div className="mx-5 mb-5">{validation}</div>}
          </Card>
        );
      })}
    </div>
  );
}
