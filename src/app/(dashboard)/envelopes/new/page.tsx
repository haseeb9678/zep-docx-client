"use client";

import { DocumentCreationWorkspace } from "@/features/envelopes/document-creation-workspace";
import { DocumentsWorkspace } from "@/features/envelopes/documents-workspace";

export default function NewDocumentPage() {
  return <><DocumentsWorkspace /><DocumentCreationWorkspace /></>;
}
