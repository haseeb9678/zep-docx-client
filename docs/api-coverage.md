# Frontend API coverage

The Next.js application is an optional sample client. Its workflows use the server's GraphQL contracts; they do not define or constrain the backend API.

## Connected workflows

| Area | Connected behavior |
| --- | --- |
| Authentication | Registration, login, refresh, logout, current-user profile, email verification, password recovery, sessions, profile settings, linked identities, and OAuth redirects. |
| Documents/envelopes | The Documents screen and dashboard show real owner-authorized envelope records, with server-side search and status filters, cursor pagination, guided draft creation from a local PDF or active template, verified PDF upload/attachment, recipient setup, field preparation, validation, issue/send, detail, and delete draft. |
| Source documents | Owner-authorized presigned PDF upload, direct PUT with server-required headers, upload confirmation/checksum verification, download URL, replacement, and document metadata. Files are not proxied through the Next.js server. |
| Recipients | Add, edit, remove, update signing mode/order, and resend an invitation for an eligible issued recipient. |
| Fields | PDF page rendering, normalized field placement/dragging, recipient assignment, field properties, and atomic `saveFields` batches using `expectedStructuralVersion` and an idempotency key. |
| Revisions | Paginated immutable revision history, recipient workflow and invitation-provider status/timestamps, revision hashes, owner-authorized submitted-values-only live preview, reissue, void, and resend operations. |
| Finalization | Poll finalization status while pending/processing, retry a failed job when allowed, list artifact metadata, download signed PDF/audit certificate, verify a supplied SHA-256 hash, and use recipient-scoped completed-document links. |
| Activity | Browse paginated owner-authorized envelope activity, including completion and provider status events with available client IP/user-agent context. |
| Templates | List, create, edit metadata, duplicate, validate, activate/archive, delete, and create an independent envelope from an active template. |
| Restricted signing | Invitation exchange, restricted context/assigned fields, issued-document preview, electronic consent, field-value save/validation, typed/drawn/uploaded signature artifacts, and final signing/approval. |

## Known gaps and limits

- **Signature assets:** typed signatures require `adoptedText` and `styleId`; the client uses that supported operation. Drawn/uploaded signatures require verified assets uploaded through the restricted signing session.
- **Signing attachments:** attachment fields can be represented by the backend, but the restricted session has no attachment-upload flow.
- **Template configuration:** template document, recipient, and field editing operations are not exposed. The client only manages the template metadata operations that exist.
- **Document library and contacts:** there is no separate document-library listing/aggregation endpoint and no contacts API. Documents therefore represent envelope-backed agreements; contact management is not exposed.
- **External file providers:** Google Drive, Dropbox, and Box import APIs are not connected. The creation wizard accepts a local PDF or an active server-backed template.
- **Send options:** passcodes and CC/final-copy email delivery settings are not exposed as envelope send options. CC recipients are supported through the existing recipient role; invitations are queued by the server.
- **Dashboard:** no aggregate counts endpoint exists. The dashboard shows recent envelope records rather than fabricated counts or a global activity feed. The envelope activity feed is available on envelope details.
- **Artifact downloads:** download operations exist for signed PDFs and audit certificates. The API lists combined-package metadata but exposes no combined-package download operation.
- **Live preview:** the creator preview shows submitted revision values only. Recipient draft values are intentionally withheld; unfinalized signature previews require verified recipient-scoped assets.
- **Field types:** the backend accepts 13 field types, including `TEXTAREA` and `ATTACHMENT`; the original Phase 8.5 feature brief listed 11. The editor uses the live backend enum, including both additional types.
- **Page rotation:** field validation rejects PDFs with non-zero page rotation. The preparation page calls out this backend restriction.
- **Pagination:** envelope search supports status/search/cursor filters, but server-side sorting and activity/metrics APIs are not available. The Documents screen's date sort only reorders the current page; it does not change server pagination order.

## Verification blockers

- No E2E test script or existing frontend E2E tests were found.
- No dedicated test account, signing invitation, email-delivery test setup, or OAuth credentials were provided. Authenticated document workflows and external signing were not exercised end-to-end.
- `npm run typecheck`, `npm run lint`, and `npm run build` are the available frontend checks.

