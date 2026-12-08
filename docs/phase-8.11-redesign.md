# Phase 8.11 client workspace redesign

## Implementation

- The workspace shell, overview, document list, and creation entry point share a responsive Zep Docx design. Existing template and account APIs continue to power their screens. Document-level activity, revision history, and delivery outcomes are available from the document details.
- New documents start with a verified PDF upload or an active template. A successfully created draft survives navigation. Recipient setup handles signer, approver, and CC roles and supports adding the signed-in user as a signer. Self-signing uses the ordinary invitation and explicit signing flow.
- Preparation uses a document-focused layout with recipient assignment, field categories, PDF zoom, contextual field settings, drag and resize operations, and ordinary-field prefills. On small screens, the field palette opens from the document toolbar.
- Review waits for queued field changes. Invitation text is saved to the existing envelope settings. The issuance result opens a confirmation that describes queued invitations. Finalization and email still use the outbox and workers.
- Issued previews take their source asset and geometry from the same revision. The finalized view uses the signed artifact. Restricted signing retains the existing credential exchange, PDF access, signature adoption, consent, and final submission contract.

## Contract changes

- `myEnvelopes` accepts `sort`, `createdFrom` (inclusive), `createdBefore` (exclusive), and `includeTotal`. It returns an optional `totalCount`. The same inputs are validated by the reusable envelope service. The owner, status, time range, and search predicates run in PostgreSQL. Pagination uses creation time and ID as ordered keys.
- `creatorSigningPreview` returns the source asset ID from the requested revision. The client requests the PDF using owner-authorized file access. Preview output excludes storage keys and recipient drafts.
- REST routes, storage contracts, and database migrations are unchanged. The updated panel should run against the updated GraphQL schema. Signing validation can also use the existing same-origin REST route when GraphQL explicitly reports the missing field.

## Verification scope

The server suite passed 91 tests in 32 files. It uses isolated fixtures and includes an HTTP GraphQL harness. It covers the cursor sort and date binding and the issued-source projection. Frontend type checking, lint, and both production builds passed.

Edge smoke testing used a synthetic PDF and intercepted API responses. Three rapid edits to the search box produced one list request. Two rapid field placements produced one `SaveFields` request containing both operations. Opening field settings produced zero requests. The preparation session used one source download authorization. The smoke test also covered the upload-to-draft flow, adding the current account as a signer, opening preparation, confirming issuance, and mobile navigation.

The workspace database, object storage, and delivery provider require an isolated environment to verify their end-to-end behavior. No query-plan, production latency, memory, render-count, or before-and-after bundle measurements were collected.

[Documents](../../docs/phase-8.11-documents.png) · [Mobile documents](../../docs/phase-8.11-documents-mobile.png) · [Dark theme](../../docs/phase-8.11-documents-dark.png) · [New document](../../docs/phase-8.11-new-document.png) · [Preparation](../../docs/phase-8.11-preparation.png) · [Send review](../../docs/phase-8.11-send.png) · [Issuance confirmation](../../docs/phase-8.11-issued.png)

Current limitations include no shared contacts directory, global activity feed, or standalone notification inbox. The onboarding checklist uses the account activity visible in bounded document queries. PDF uploads use the existing workspace limits. The editor exposes implemented field types and ordinary-value prefills. Automatic signing dates are server-owned. Attachment collection, field suggestion, and cloud-import controls are absent from the wizard.

