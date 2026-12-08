# Frontend architecture and workflow boundary

## Framework boundary

`dev-client` is a replaceable Next.js reference implementation, not a server component. The server owns authentication, authorization, workflow state, validation, document processing, signing, idempotency, and storage access. A future Angular client can consume the same REST/GraphQL contracts without depending on this application's routes, React components, or package manifest.

## Client organization

- `src/app/` contains route composition and page-level workflow entry points.
- `src/features/<domain>/` contains domain API services, hooks, and focused UI such as envelope preparation and PDF upload.
- `src/lib/graphql-client.ts` centralizes GraphQL transport, access-token refresh, authentication retry behavior, idempotency headers, and connectivity-aware mutation blocking.
- `src/stores/` contains browser-only connectivity, navigation, and restricted signing-session state.
- `src/components/` contains shared layouts, providers, and UI primitives.
- `src/types/api.ts` contains client-side representations of server contracts; it is not generated server code.

Feature services call the backend rather than calling other feature UI. The UI displays server errors and does not fabricate records or success results. Field changes use the server's atomic `saveFields` operation and structural-version conflict guard. Owners can edit the working envelope regardless of lifecycle status; server-owned issued revisions and signature evidence remain immutable.

The authenticated workspace's Documents screen and dashboard use the owner-authorized envelope list API; each row represents a real envelope-backed agreement, not a separate library record. Recipient summaries are loaded through the existing batched GraphQL recipient loader rather than a per-row detail request. The document preparation route uses a full-screen editor layout without the general workspace navigation. Navigation omits contacts and global activity because neither has a corresponding client-wide workflow/API.

## Session bootstrap and loading UI

The browser keeps access tokens in memory and restores them from the HttpOnly refresh-cookie flow on a full page load when a route needs creator authentication. The bootstrap does not repeat that refresh after the session is resolved during client navigation. Protected and guest gates use the shared top-edge indeterminate progress indicator while authentication is unresolved; route-level loading fallbacks use the same lightweight indicator. The backend still decides whether the session is valid.

## Documents

The owner list uses a bounded keyset query ordered by creation time and ID. The cursor binds the search, status, date range, and sort direction. Documents requests a filtered count with its page of records. Overview uses smaller pages without counts. The recipient loader batches related recipients across the page. Searching waits for a 300 ms pause and obsolete fetches receive the query abort signal.

## Guided document setup

The creation wizard verifies one PDF through the direct upload workflow before creating a draft. Template creation uses the active-template copy operation. A creation attempt keeps stable idempotency keys for draft creation and source attachment. If attachment fails after creation, the wizard can retry against the same draft and verified asset. The saved draft remains accessible from Documents. The preparation toolbar flushes field batches before opening review. Successful issuance opens a confirmation and the worker handles invitation delivery.

Cloud-drive imports, passcodes, and final-copy email settings are not exposed by the current API and are not represented as working controls. Template imports are limited to active templates and the existing template-copy contract. CC recipients use the existing recipient role.

```mermaid
flowchart LR
    S[Choose source] --> U[Verify uploaded PDF]
    S --> T[Select active template]
    U --> D[Create draft and attach source]
    T --> D2[Copy template as draft]
    D --> R[Add recipients]
    D2 --> R
    R --> P[Prepare fields]
    P --> F[Flush field batches]
    F --> V[Review and issue]
    V --> C[Show issued confirmation]
```

## Field synchronization

```mermaid
flowchart LR
    P[Place, move, resize, or edit] --> Q[Optimistic pending operations]
    Q --> B[Debounce and freeze batch]
    B --> S[Versioned saveFields with idempotency key]
    S -->|Success| C[Update query cache]
    C --> Q
    S -->|Error| R[Retain exact batch for retry]
```

The editor applies pending and in-flight operations over its latest server fields. The Prepare queue debounces edits for 800 ms and flushes continuously changing edits after at most 3 seconds. Both Prepare batches and recipient draft saves retry online transient network, timeout, rate-limit, and server failures up to twice with exponential backoff and jitter; each immutable batch keeps its idempotency key and new changes accumulate behind it. If signing review is opened, the editor waits for the queue to drain.

## Creator document representations

The preparation editor uses the mutable working configuration over the immutable source PDF. The live signing preview instead uses revision-specific geometry and the owner-authorized `creatorSigningPreview` query; that query exposes only submitted field values, never another recipient's draft values. The client polls this query at the envelope level while signing is active and renders read-only overlays on the PDF identified by the revision snapshot. Older revisions with missing source metadata remain unavailable in live preview. Once finalization is complete, the finalized mode loads the actual signed PDF artifact rather than relabeling the source PDF.

```mermaid
flowchart LR
    W[Mutable working fields] --> P[Prepare mode]
    S[Immutable source PDF] --> P
    R[Immutable issued revision snapshot] --> L[Live preview mode]
    V[Submitted field values only] --> L
    S --> L
    J[Finalization job] --> F[Immutable signed PDF]
    F --> D[Finalized mode]
```

## File workflow

1. The browser requests a source-PDF upload from the server.
2. The browser uploads directly to the returned presigned URL using only the required headers and without browser credentials.
3. The browser asks the server to confirm the upload and checks the returned ready state and checksum.
4. The owner can preview the verified PDF, prepare fields, and save field batches through GraphQL.
5. Finalization metadata and signed artifacts are read through revision-scoped API operations.

The frontend does not choose a storage provider or access storage credentials. The backend can change from its current storage implementation independently of this client.

```mermaid
flowchart LR
    A[Authorized source asset] --> B[Fetch and cache PDF bytes]
    B --> U[Viewer object URL]
    U --> P[PDF.js renders selected page]
    F[Normalized field coordinates] --> O[React overlay aligned to rendered page]
    P --> O
    U --> C[Revoke object URL when viewer releases it]
```

## Restricted signing

Invitation tokens are exchanged for a limited signing credential held in an in-memory client store. Restricted queries and mutations do not use the creator's access token. The API returns revision-scoped PDF access and restricted signature upload URLs. The preflight query and REST validation route share server-side validation. The client uses REST when GraphQL explicitly reports that the validation field is absent and the REST and GraphQL origins match.

Recipient field edits use a session-scoped optimistic store with per-field subscriptions. A frozen batch keeps its idempotency key across retries. Review drains pending writes and calls restricted preflight before offering explicit confirmation. Acknowledgement updates the saved baseline instead of replacing newer local input. Reconnection validates the active revision before resuming. See the [Phase 8.12 portal report](./phase-8.12-signing-portal.md).

## Issuance and background work

```mermaid
flowchart LR
    I[Issue immutable revision] --> O[Queue invitations in outbox]
    O --> M[Email worker records provider outcome]
    S[Explicit signer submission] --> A[Commit signatures and progress]
    A --> N[Queue recipient completion work]
    A -->|All required actions complete| F[Queue PDF finalization]
    F --> D[Store immutable signed PDF]
    D --> E[Queue creator and recipient emails]
    N --> M
    E --> M
```

## Extending the client

Before adding a workflow, verify the GraphQL/REST schema and authorization path. If an operation is unavailable, keep the page informational and document the gap instead of synthesizing data or invoking a broader-privilege endpoint. Keep backend contracts independent of the client framework and update [API coverage](./api-coverage.md) when integrations change.
