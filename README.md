# Zep Docx Development Client

An independent, replaceable Next.js sample frontend for the Zep Docx server. It provides a polished marketing page, working account flows, and clearly labeled document-workflow integration points. It runs on port `4200` by default.

This application is sample tooling, not a backend dependency. The backend REST and GraphQL contracts are framework-neutral and may be used by Angular or another frontend. No Next.js package or route is required by the server.

## Requirements

- Node.js 20 or later
- npm
- The Zep Docx server running locally or a reachable server URL

## Run locally

From this directory:

```powershell
npm install
Copy-Item .env.example .env.local -NoClobber
npm run dev
```

Open [http://localhost:4200](http://localhost:4200). If `.env.local` already exists, keep it and update its values rather than overwriting it.

## Environment

| Variable | Purpose | Local default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Server base URL, including the origin used by Google and GitHub sign-in | `http://localhost:5000` |
| `NEXT_PUBLIC_GRAPHQL_URL` | GraphQL endpoint | `http://localhost:5000/graphql` |
| `NEXT_PUBLIC_APP_NAME` | Browser-visible product name | `Zep Docx` |

These are public client settings. Do not put credentials, signing secrets, or private API keys in `NEXT_PUBLIC_*` variables.

The server must allow the client origin in its CORS configuration. OAuth redirects use the server's `CLIENT_URL` unless the client origin is explicitly trusted by the server. Google and GitHub sign-in also require their provider credentials and callback URLs to be configured on the server.

## Connected server features

The client uses the server's GraphQL API for:

- Registration, login, refresh, logout, and current-user profile.
- Email verification and resend, forgot-password, and reset-password flows.
- Profile updates, password changes, session listing/revocation, and linked-identity listing/unlinking.
- Google and GitHub OAuth redirects and callback session restoration.

The GraphQL URL is configurable through `NEXT_PUBLIC_GRAPHQL_URL`. Requests include browser credentials for the HttpOnly refresh cookie; access tokens are held in memory and are not written to local storage.

The client also connects to the server's envelope, document, recipient, field, revision, template, file, finalization, and restricted-signing APIs. See [API coverage](./docs/api-coverage.md) for connected operations and limitations.

## Interface and accessibility

The client uses a sky-blue light theme by default and supports a dark theme. The accessibility menu is available in page headers and can increase text size, strengthen contrast, and reduce motion. Keyboard users can use the skip-to-content link; route-specific loading skeletons and reduced-motion preferences are supported. When signed in, the home-page avatar opens the workspace, whose pages do not show the marketing footer. The home-page capabilities table describes only the APIs currently connected to the client.

## Current limitations

Contacts and document-library aggregation endpoints are not available, so those views remain explicitly informational. Template metadata can be managed, but template document, recipient, and field editing operations are not exposed. Restricted signing has no recipient-authorized PDF download or signature-image upload operation; the client therefore disables final signing and approval instead of presenting a fake document preview. Dashboard counts and activity are not fabricated.

The Next.js client is an optional sample. See [frontend architecture](./docs/frontend-architecture.md) before replacing it with Angular or another framework.

## Checks

```powershell
npm run typecheck
npm run lint
npm run build
```
