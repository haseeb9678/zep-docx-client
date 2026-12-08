# Zep docx redesign and sign-in handoff

## Architecture and design

The Next.js client uses shared layouts, shadcn/Radix controls, Tailwind tokens, TanStack Query, and Zustand. Express and GraphQL own the session, signing, revision, and artifact state. The redesigned frontend reads those contracts through the existing services.

- The public homepage has a product preview built in React, an isolated signing demo, a feature grid, workflow and template examples, a capability comparison, API examples, and an FAQ. The demo keeps its data in the browser and generates local sample downloads.
- The public mobile menu and mobile footer have click-to-expand sections. The desktop workspace sidebar has expandable Documents and Settings groups. When the sidebar is collapsed, those groups open icon menus. The sidebar uses the existing local preference.
- The palette uses blue and indigo for primary actions, neutral surfaces for dense views, and semantic colors for document statuses. The mark and favicon use the same paper-and-signature design. Self-hosted Poppins styles headings, and Geist styles body text and code.
- The workspace includes a document search dialog, an owner-scoped dashboard, filter panels, a semantic document table, and cursor navigation. The table adapts to a stacked layout at narrow container widths.
- The editor keeps the existing field placement and saving flow and adds a collapsible desktop palette. Signing shows the shared brand and retains the server-driven consent, progress, and finalization states.
- The global accessibility controls persist text size, contrast, spacing, link emphasis, focus, theme, and motion preferences. Shared entries, menus, dialogs, and sidebar groups use short transitions that respect reduced motion.
- Public metadata, a sitemap, and robots configuration are available. Set `NEXT_PUBLIC_SITE_URL` to the public origin for canonical URLs and sitemap entries.

## Data and authentication

`myEnvelopeDashboard` aggregates the signed-in owner's records by UTC creation date and server-defined status. It includes completion rate inputs, signing duration, and a workspace-wide template count. It polls every 8 seconds during finalization and every 30 seconds while signing is active. Background polling pauses for hidden or offline tabs. Searches and pagination run on the server.

The redesigned login uses the additive GraphQL mutation `signIn(input: LoginInput!)`. A correct password for an active, email-verified account returns `session` and sets the normal refresh cookie. An unverified account returns `challenge` and uses the existing OTP verification and resend flow. Signup and existing GraphQL `login` consumers retain their contracts. Both paths use password verification and the existing rate limits. Run the updated API alongside the updated frontend.

## Key files and dependencies

- `src/components/layouts/marketing-shell.tsx`, `dashboard-shell.tsx`, and `auth-shell.tsx`
- `src/components/shared/site-footer.tsx`, `accessibility-controls.tsx`, and `brand.tsx`
- `src/app/globals.css`, `src/components/ui/accordion.tsx`, `select.tsx`, and `dialog.tsx`
- `src/features/marketing/`, `src/features/envelopes/documents-workspace.tsx`, and `src/app/(dashboard)/dashboard/page.tsx`
- `src/features/auth/auth-service.ts` and `src/features/auth/auth-forms.tsx`
- Server `src/modules/envelopes/envelope-dashboard.service.ts` and `src/modules/auth/auth.service.ts`
- Dependencies include Recharts, the Radix accordion, navigation menu, tabs and select primitives, Geist, and local Poppins.

## Comparison sources

Capability labels point to vendor documentation. Unverified entries are shown explicitly in the comparison.

- [SignWell template API](https://developers.signwell.com/reference/createtemplate)
- [DocuSign eSignature API](https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/)
- [Adobe Acrobat Sign API](https://developer.adobe.com/acrobat-sign/docs/overview/developer_guide/apiusage)
- [PandaDoc API plans](https://support.pandadoc.com/en/articles/17236207-compare-api-feature-access-by-plan)
- [Dropbox Sign signature requests](https://developers.hellosign.com/api/signature-request)

## Run and review

Run `npm ci` within each project before first use. Start the API from `server` with `npm run dev`, and start the frontend from `dev-client` with `npm run dev`. The frontend uses port 4200. Run `npm run build`, `npm run lint`, and `npm run test:unit` in `dev-client`, and `npm run typecheck` and `npm test -- --maxWorkers=2` in `server`.

Screenshots are in [ui-redesign](./ui-redesign/). Protected screens use synthetic browser fixtures.

### Footer newsletter

Create a Product Updates topic in Resend with opt-out as its default subscription and set its ID as `NEWSLETTER_RESEND_TOPIC_ID` on the API. The existing `RESEND_API_KEY` can be used if it has Contacts access. Set `NEWSLETTER_RESEND_API_KEY` to use a separate key with that access. The app opts contacts into the configured topic and preserves global unsubscribes. Use the same topic when sending a broadcast. [Resend topic setup](https://resend.com/blog/unsubscribe-topics)

## Verification on December 8, 2026

- The Next.js production build and ESLint passed. All 9 client unit tests passed.
- Server type checking and all 144 server tests passed. The audit-certificate test timed out during concurrent runs and passed in the single-worker suite.
- Chromium checked the landing page, dashboard, document list, PDF editor, and recipient signing portal at 320, 375, 390, 430, 640, 768, 1024, 1280, 1440, and 1920 pixels. It exercised both login responses, mobile navigation, persisted accessibility settings, document filtering, and a dashboard custom date range.
- The browser demo advanced through sequential signatures and downloaded its sample PDF. The recipient portal opened its type, draw, and upload controls against a synthetic invitation.

## Remaining verification and product gaps

- Run a complete staging signing workflow using nonproduction recipients and storage. Verify drawn, uploaded, and typed signatures and initials in the actual signed PDF, along with finalization retries and audit downloads.
- Run a formal accessibility audit and collect production Core Web Vitals. Keyboard controls, reduced-motion support, and viewport smoke checks cover only part of that validation.
- A global notifications inbox, storage quota reporting, and historical usage trends require supporting API data. Public pricing, approved customer stories, official social links, and legal/support destinations require product-provided content.
- The dashboard aggregation needs a read-only check against the target PostgreSQL environment. Unit tests use fixture rows and test the owner and date predicates.

