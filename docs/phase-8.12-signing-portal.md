# Phase 8.12 recipient signing portal

## What changed

The earlier route used uncontrolled page inputs, a whole-form save, and a progress check based mostly on nonempty values. The issued PDF, invitation exchange, signature artifact upload, and restricted GraphQL routes were already available. The portal now uses a sticky header and progress bar, a document-first viewer, a desktop field panel, and a mobile field sheet and action bar. The welcome step presents the server consent text. Recipients can choose their next required field across pages and review the issued PDF before explicitly confirming.

- The recipient page delegates to `recipient-signing-portal.tsx`. `signing-field-controls.tsx` renders PDF overlays and field inputs, and `signing-values.ts` formats and validates draft values.
- The existing PDF.js worker and viewer render the selected page independently of field controls. The portal makes one authorized PDF request per viewing session and revokes its object URL when the viewer unmounts. A reload authorizes a fresh session and restores saved values.
- The signature dialog supports type, draw and upload. Typed signatures send text/style metadata directly and avoid a redundant PNG upload; drawn and uploaded images still use verified, recipient-scoped storage. Repeating an unchanged verified appearance reuses its artifact, and the verify control stays disabled until the input changes. Adopted values appear immediately and are saved to the field in the background. Drawn strokes can be undone, and appearances can be reused for another field of the same type. Signature and initials purposes remain distinct.
- Existing GraphQL operations handle invitation exchange, consent, field loading, PDF authorization, signature artifacts, batch saving, preflight, and submission. The server adds sender and consent display data, a viewer-assignment flag on field projections, and scoped completion access on successful submissions.
- The server validates actual values at preflight and again under the envelope lock during submission. Other recipients’ positions and eligible submitted ordinary values are visible. Their draft values, configuration, and private signature images stay out of the projection.
- Approvals and signatures share the same completion path. The next eligible sequential recipient is invited using the issued revision’s identity and email plus the existing outbox. Final PDF generation and delivery run in the existing workers. Long field values that exceed their issued PDF bounds go in an appendix. They retain their field name and source page.
- The portal receives and displays a completion outcome only after the server commits the recipient’s action. A download control appears after the existing completion-link query confirms that the finalized document is available.

## Synchronization and progress

The per-session Zustand store holds normalized draft values. Overlay selectors subscribe by field ID. Progress counts valid required recipient actions, treats a radio group as one action, accepts numeric zero, and excludes read-only and server-generated fields. Previewing an appearance and reaching 100% are separate from the recorded signature.

The queue coalesces field edits after 800 ms, with a 3-second maximum wait. Each frozen batch preserves its idempotency key and is serialized with later changes. Acknowledging an older batch updates the saved baseline without replacing newer local values. Reconnection checks the active credential and revision, reconciles fields, then safely resumes pending drafts. Review waits for the queue and the authoritative preflight. The same submission key is used to retry an uncertain response.

```mermaid
flowchart LR
    Input[Field edit] --> Local[Local value and progress]
    Input --> Queue[Coalesced pending changes]
    Queue --> Batch[Revision-scoped idempotent batch]
    Batch --> Saved[Server validates and records draft]
    Saved --> Baseline[Update saved baseline]
    Review[Review and finish] --> Drain[Wait for pending saves]
    Drain --> Check[Server preflight]
    Check --> Confirm[Explicit confirmation]
    Confirm --> Commit[Atomic recipient action]
    Commit --> Background[Outbox and PDF workers]
```

## Security and operational scope

Credentials, PDF blobs, completion access tokens, and local pending values live in memory. The signing and completion routes use a no-referrer policy and no-store headers and suppress Next.js development request logging for token-bearing paths. Signing calls use the restricted credential. The finalization worker reads only issued field positions and submitted evidence, alongside separately issued prefilled values. The creator can continue to see submitted values through the existing authorized revision preview.

The backend and panel should be deployed together for the updated GraphQL selections. No database migration is required. Testing used isolated fixtures and intercepted browser traffic. Live Neon, storage, provider delivery, query plans, and broad production latency and memory comparisons require an isolated integration environment.

Ordinary text in generated PDFs still uses the renderer’s existing Helvetica encoding. Text that requires unsupported glyphs can still prevent finalization.

## Verification

- Both production builds and type checks passed. Frontend lint passed. The frontend signing tests passed 3 cases, and the backend suite passed 100 tests across 34 files.
- Edge exercised valid, expired, and invalid invitations, electronic consent, the field controls, desktop and mobile navigation, touch drawing, signature reuse, and download availability. Authorization tests covered another recipient’s fields, submitted values, invalid credentials, superseded revisions, and signing order. Transaction fixtures also checked sequential advancement and parallel finalization.
- A run with delayed save responses kept the newer optimistic value visible when the older response arrived. Pending changes survived a simulated offline transition and were saved after session and revision revalidation. The first submission response was forced to fail and the retry reused the same idempotency key.

| Browser fixture measurement | Result |
|---|---:|
| Requests while entering four field changes | 0 |
| Background save after those edits | 1 request with 4 updates |
| Authorized source PDF downloads before completion | 1 |
| First text overlay observed after input | 123 ms, including DevTools polling |
| GraphQL requests for the entire test, including invalid invitations, offline recovery, three signature adoption methods and a submission retry | 31 |

The PDF canvas node stayed the same during ordinary edits. Field overlays subscribe by field ID and the PDF surface is memoized independently. There was no progress-specific request while filling the document. These observations are from the local fixture and do not benchmark the deployed service.

[Welcome](../../docs/phase-8.12-welcome.png) · [Desktop](../../docs/phase-8.12-desktop.png) · [Dark mode](../../docs/phase-8.12-dark.png) · [Tablet](../../docs/phase-8.12-tablet.png) · [Mobile](../../docs/phase-8.12-mobile.png) · [Signature dialog](../../docs/phase-8.12-signature.png) · [Confirmation](../../docs/phase-8.12-confirm.png) · [Completion](../../docs/phase-8.12-complete.png)
