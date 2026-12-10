# Make My Marriage

Make My Marriage is a Next.js modular monolith for collaborative wedding planning. Its approved baseline documents are in [`docs/`](docs/).

## Development

Use Node.js 22 (or Node.js 20.19 or newer) and npm. Copy `.env.example` to `.env.local`. Account and workspace onboarding requires a MongoDB Atlas `MONGODB_URI` and a random `JWT_SECRET` of at least 32 bytes. Other provider variables remain optional until their feature is implemented. Never put real credentials in `.env.example` or commit `.env.local`.

```sh
npm run dev
```

## Architecture

- App Router pages are grouped into marketing, authentication, onboarding, dashboard, and public route groups under `src/app/`.
- Dashboard URLs are explicit under `/dashboard`; a shared authenticated-layout slot is in `src/app/(dashboard)/layout.tsx`.
- Domain services, schemas, and models belong in `src/features/`. Route Handlers belong under `src/app/api/v1/` and should call feature services.
- Shared UI foundations live in `src/components/`; environment validation and the cached Mongoose connection helper live in `src/lib/`.
- MongoDB Atlas and Mongoose are the persistence direction. Keep database operations in the Node.js runtime.
- Authentication, wedding membership authorization, APIs, integrations, and feature data flows are not implemented yet. Do not use the scaffold pages with real data until server-side access checks are in place.

## Routes

- `/` — marketing landing page
- `/login`, `/signup` — authentication placeholders
- `/wedding/new` — wedding onboarding placeholder
- `/dashboard` and `/dashboard/{events,tasks,guests,invitations,vendors,expenses,website,gallery,livestream,members}` — dashboard scaffold pages
- `/w/[slug]`, `/invite/[token]`, `/gallery/[token]` — public page placeholders

## Useful commands

```sh
npm run dev
npm run lint
npm run typecheck
npm run build
```

External providers (Resend, Google Places, and Cloudflare R2) are architecture decisions; their SDKs and feature workflows are intentionally not installed or implemented in this scaffold.
