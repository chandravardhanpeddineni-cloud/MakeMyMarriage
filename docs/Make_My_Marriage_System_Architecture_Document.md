**MAKE MY MARRIAGE**

# System Architecture Document

Approved Architecture  |  Version 1.0  |  December 2026

A practical modular-monolith architecture for collaborative Indian wedding planning.

# Document Control

| Field | Value |
| --- | --- |
| Product | Make My Marriage |
| Document | System Architecture Document (SAD) |
| Version | 1.0 |
| Status | Approved architecture baseline |
| Date | December 2026 |
| Primary deployment | Vercel |
| Application runtime | Node.js / Next.js |

# 1. Introduction

## 1.1 Purpose

This document describes the proposed system architecture for Make My Marriage. It defines the application structure, major components, data flow, authentication, database approach, file storage, external integrations, security boundaries, deployment model, and operational practices for Version 1 (V1).

## 1.2 Product Overview

Make My Marriage is a collaborative wedding-management web application for couples and their family members. It provides a shared workspace to organize wedding events, tasks, guests, invitations, RSVPs, vendors, expenses, a public wedding website, and a private photo gallery.

## 1.3 Architectural Goals

- Keep V1 simple to build, deploy, operate, and maintain.

- Use a modular monolith rather than microservices.

- Provide secure wedding-level data isolation between users and weddings.

- Support collaboration through Owner and Member roles.

- Use managed infrastructure where it reduces operational burden.

- Keep integrations replaceable behind application modules.

- Leave room for future growth without introducing unnecessary infrastructure now.

# 2. Scope and Assumptions

## 2.1 V1 Functional Scope

- Authentication and user management

- Wedding creation and management

- Wedding member collaboration

- Events and tasks

- Guest records, digital invitations, and RSVP

- Vendor discovery and saved vendor records

- Expense tracking

- Public wedding website with predefined themes

- Private wedding gallery

- Guest photo uploads through unique links or QR codes

- YouTube livestream embedding

## 2.2 Roles

| Role | Responsibilities |
| --- | --- |
| Owner | Creates and owns the wedding workspace; manages members and wedding-wide information. |
| Member | Collaborates on wedding planning within the permissions provided by V1. |
| Guest (no account) | Views invitation/wedding pages, submits RSVP, and may upload photos through a unique link. |

V1 intentionally keeps authorization simple. It does not introduce complex, configurable role-based access control.

## 2.3 Explicit V1 Exclusions

- Multiple weddings per user

- Professional wedding-planner accounts

- Complex RBAC or granular permission builder

- Guest accounts and household modelling

- Individual RSVP for every member of a household

- Accommodation and travel management

- Budget limits, split expenses, installment workflows, receipts, and payment transaction history. Expenses may store one current cumulative amount-paid value for balance summaries.

- Vendor marketplace, booking, or payments

- SMS/WhatsApp automation

- Realtime dashboards and realtime notifications

- Activity/audit log product features

- Drag-and-drop website builder or custom domains

- Native livestreaming infrastructure

- Complex photo permission management

# 3. Architecture Overview

## 3.1 Architectural Style

V1 uses a Modular Monolith. The application is deployed as one Next.js application, while its business capabilities are separated into clear modules. Modules share the same codebase and deployment but expose well-defined service boundaries.

## 3.2 High-Level Architecture

| Layer | Technology / Responsibility |
| --- | --- |
| Presentation | Next.js App Router, React, TypeScript |
| Application/API | Next.js Route Handlers exposing REST endpoints |
| Validation | Zod request and input validation |
| Business modules | Domain-focused services and repositories |
| Persistence | MongoDB Atlas with Mongoose |
| Authentication | Custom email/password authentication; secure HTTP-only cookie session |
| Image storage | Cloudinary authenticated image assets |
| Image delivery | Server-generated signed Cloudinary URLs; application-authorized download routes |
| Email | Resend Batch API |
| Vendor discovery | Google Places API |
| Hosting | Vercel |
| Operational logs | Vercel runtime/application logs |

## 3.3 High-Level Request Flow

1. Browser sends a request to a Next.js page or API route.

1. For protected API routes, the application reads and verifies the session cookie.

1. The route validates the request payload using Zod.

1. The route invokes the relevant module service.

1. The service checks wedding membership/ownership and business rules.

1. Mongoose reads or writes the relevant MongoDB documents.

1. The API returns a consistent response to the browser.

## 3.4 Architecture Diagram (Logical)

Browser / Next.js UI  →  Next.js Route Handlers (REST)  →  Authentication & Authorization  →  Domain Services  →  Mongoose  →  MongoDB Atlas

Supporting integrations: Next.js application → Resend (email); browser → application-issued signed upload parameters → Cloudinary; gallery reads and downloads → application authorization → signed Cloudinary delivery; vendor search → Google Places API; application deployment → Vercel.

# 4. Application Architecture

## 4.1 Next.js Application

Use Next.js App Router with TypeScript. The same application hosts the web interface and backend REST endpoints through Route Handlers. A separate Express server is not required for V1.

## 4.2 Proposed Route Groups

| Route area | Purpose |
| --- | --- |
| (auth) | Signup, login, logout, password-related screens |
| (dashboard) | Authenticated wedding workspace and planning modules |
| (public) | Public wedding website and invitation pages |
| api/v1 | Versioned REST API Route Handlers |

## 4.3 Backend Request Pipeline

1. Parse request and identify the endpoint.

1. Authenticate the user when the route is protected.

1. Authorize access to the target wedding/resource.

1. Validate input with Zod.

1. Execute controller/service logic.

1. Read/write through Mongoose models or repositories.

1. Return a consistent success or error response.

## 4.4 Backend Modules

| Module | Main responsibility |
| --- | --- |
| Auth | Signup, login, logout, session verification |
| Users | User profile and account information |
| Weddings | Wedding workspace creation and settings |
| Members | Owner/Admin/Manager membership and invitations |
| Events | Wedding event records and schedules |
| Tasks | Planning tasks and completion status |
| Guests | Guest directory and contact details |
| Invitations | Digital invitation creation and delivery |
| RSVP | Guest responses |
| Vendors | Google Places discovery and saved vendor records |
| Expenses | Wedding expense records |
| Website | Public wedding website and predefined themes |
| Gallery | Wedding albums, photo metadata, access links, and photo downloads |
| Cloudinary | Signed image uploads, authenticated asset delivery, and asset deletion |
| Livestream | YouTube livestream embed configuration |
| Email | Resend batch email integration |

# 5. Authentication and Authorization

## 5.1 Authentication Requirements

- Email and password signup; email verification is not required in V1.

- Passwords are stored only as secure password hashes, using Argon2id as the recommended algorithm.

- Login establishes a session represented by a JWT in a Secure, HttpOnly cookie.

- Logout clears the cookie and invalidates the session according to the selected token lifecycle strategy.

## 5.2 Session Design

The approved direction is custom API-based authentication with JWT and secure HTTP-only cookies. Exact access-token lifetime, refresh-token rotation, server-side invalidation, and device/session management remain implementation decisions to finalize before production.

## 5.3 Authorization and Wedding Isolation

Every protected wedding resource must be checked against the authenticated user's membership in the relevant wedding. Never rely only on a weddingId supplied by the browser. The server must verify membership and role before reading or mutating wedding-scoped data.

## 5.4 Onboarding

1. User signs up or logs in.

1. The user proceeds to create a wedding or join an existing wedding.

1. A wedding owner can invite family members using a unique invitation link or code.

1. The system assigns the Owner, Admin, or Manager role. Owners and Admins can manage invitations, change roles of other non-owner members, and remove other workspace members; Managers can collaborate in the workspace. The Owner and the signed-in admin cannot be changed or removed through member management.

# 6. Data Architecture

## 6.1 Database

MongoDB Atlas is the selected managed database. Mongoose is the proposed ODM for schemas, validation integration, and model access. The database design document should define the final document shapes, references, indexes, and deletion behavior.

## 6.2 Core Collections (Conceptual)

| Collection | Purpose / relationship |
| --- | --- |
| users | User accounts and profile data |
| weddings | Wedding workspace and core settings; one owner per wedding |
| weddingMembers | User-to-wedding membership and role |
| events | Events belonging to a wedding |
| tasks | Tasks belonging to a wedding; may reference an event |
| guests | Guest records belonging to a wedding |
| invitations | Invitation records and delivery metadata |
| rsvps | Guest responses linked to a guest/invitation |
| vendors | Saved vendor records linked to a wedding; may retain Google Place ID |
| expenses | Expense records belonging to a wedding |
| weddingWebsites | Public website configuration and selected predefined theme |
| weddingGalleryAlbums | Wedding gallery albums, event association, guest-sharing flag, and cover photo |
| weddingGalleryPhotos | Cloudinary asset metadata scoped to a wedding and album |
| weddingInvites | Member invitation tokens/codes and expiry/status |

## 6.3 Data Modelling Principles

- Include weddingId on wedding-scoped documents to support tenant isolation and efficient filtering.

- Use references where entities have independent lifecycles or are queried independently.

- Use embedded subdocuments for small, tightly coupled data where appropriate.

- Validate all incoming data at the API boundary with Zod and enforce important invariants in services/database constraints where applicable.

- Define indexes for common queries, including weddingId plus relevant sort/filter fields.

- Avoid designing complex household or per-person guest models because they are excluded from V1.

## 6.4 Indexing Recommendations

- users.email: unique index

- weddingMembers: unique compound index on weddingId + userId

- wedding-scoped collections: index weddingId and common query/sort fields

- guest lookup: weddingId plus normalized email/phone where applicable

- invitation and join tokens: unique token hash and expiry/status fields

- gallery albums: weddingId and creation timestamp; weddingId, sharedWithGuests, and creation timestamp for guest-visible albums
- gallery photos: weddingId, albumId, and creation timestamp; unique publicId

# 7. File Storage and Gallery Architecture

## 7.1 Storage Choice

Cloudinary is the image-storage and delivery provider. Images use the `authenticated` delivery type. MongoDB stores album and asset metadata; image bytes and Cloudinary credentials remain in Cloudinary and server environment configuration respectively. The current implementation supports JPG, PNG, and WebP uploads up to 10 MB and does not add an image transformation pipeline.

## 7.2 Upload Flow

1. An authorized workspace member requests upload authorization from the application for a specific wedding album.

1. The application checks the member's wedding role and album ownership, then signs Cloudinary upload parameters for an authenticated asset with a generated asset ID and allowed image formats.

1. The browser uploads directly to Cloudinary using the signed parameters; the Cloudinary API secret remains on the server.

1. The application checks the resulting Cloudinary asset and enforces the 10 MB stored-photo limit before writing its metadata to MongoDB; invalid assets are removed as best-effort cleanup.

1. The browser/application confirms completion; the application stores metadata in MongoDB.

## 7.3 Private Gallery Access and Delivery

Workspace gallery reads require wedding membership. A single unlisted, revocable per-wedding link can expose only albums explicitly marked as shared. The public route verifies the link and sharing state before listing the selected albums. Cloudinary authenticated delivery URLs are signed on the server. Photo downloads go through an application route that rechecks workspace membership or guest-link album access before returning an attachment. Previously issued signed Cloudinary URLs are not individually time-limited, so disabling the guest link blocks future public-page access but does not revoke URLs already copied.

The public gallery route verifies the HMAC link, wedding status, and album sharing flag on each request. Download routes repeat that authorization check before proxying the image as an attachment. Signed Cloudinary image URLs are not individually time-limited.

## 7.4 Guest Upload Links

Guest uploads are outside the current increment. Guest gallery access uses one per-wedding HMAC-signed link; only shared albums and their photos are returned. Disable or rotate the link to stop access through the public gallery route.

# 8. Email Architecture

## 8.1 Provider and Sending Model

Resend is the selected email provider. V1 uses the Resend Batch API with small batches and does not introduce a separate queue, Kafka, RabbitMQ, or Redis.

## 8.2 Processing Flow

1. The application creates the invitation or email content.

1. The email module builds a bounded batch of messages.

1. The application calls the Resend Batch API and awaits the result within the request lifecycle.

1. The application records the outcome needed for basic operational visibility and reports failures appropriately.

Do not rely on unawaited background promises in Vercel functions. Keep batches within the provider's current limits. If sending volume outgrows this approach, introduce a durable asynchronous mechanism as a future enhancement.

# 9. Vendor Discovery and Location Data

## 9.1 Vendor Discovery

Google Places API (Places API New Text Search) is used for server-side vendor discovery. Search results are requested only when a signed-in member submits a search, use a field mask for place ID, display name, formatted address, and primary type, and are returned to the client without caching. Results include Google Maps attribution. Workspace members can save a Place ID as a Maps link, but vendor names, categories, addresses, and contact details must be entered into the app by the user rather than copied from Google Places. Manual vendor entry does not require Google configuration. The API key is server-only and configured as `GOOGLE_PLACES_API_KEY`.

V1 does not include a vendor marketplace, booking workflow, vendor payments, or transaction handling. Google Places attribution and applicable storage/use policies must be followed.

## 9.2 Location Representation

The V1 vendor model stores a member-entered location/address string and an optional Google Place ID. Google Places search result content is transient and is not written into MongoDB. GeoJSON/geospatial indexing can be introduced if proximity search becomes a requirement; it is not necessary by default.

# 10. Validation, API Design, and Error Handling

## 10.1 Validation

Use Zod to validate request bodies, query parameters, route parameters, and relevant environment configuration. Validation should happen before business logic executes.

## 10.2 API Convention

A versioned prefix such as /api/v1 is recommended for REST endpoints. Use consistent response and error shapes. The exact endpoint catalogue belongs in the API Specification document.

## 10.3 Error Handling

- Return appropriate HTTP status codes.

- Avoid leaking stack traces, secrets, database details, or internal tokens to clients.

- Distinguish validation, authentication, authorization, not-found, conflict, and unexpected server errors.

- Log actionable server-side context without logging passwords, session tokens, or private upload tokens.

# 11. External Integrations

| Integration | Purpose | V1 approach |
| --- | --- | --- |
| Cloudinary | Image storage and delivery | Authenticated assets; signed direct uploads and delivery URLs; server-side asset validation and deletion |
| Resend | Email delivery | Batch API, small batches, awaited request handling |
| Google Places API | Vendor discovery | Search and select/save vendor records |
| YouTube | Livestream | Embed YouTube livestream; no native streaming infrastructure |

# 12. Deployment and Environments

## 12.1 Hosting

Deploy the Next.js application to Vercel using the Node.js runtime. Next.js Route Handlers provide the backend API; a separate Express deployment is not required.

## 12.2 Environments

- Local development

- Preview/staging deployments

- Production

Use separate environment configuration and, where practical, separate database/storage resources or credentials for non-production and production.

## 12.3 Configuration

Secrets and credentials (MongoDB connection string, JWT/session secrets, Resend API key, Google Places key, Cloudinary cloud name/API key/API secret, and signing secrets) must be stored in the deployment platform's environment-variable/secret configuration, not committed to source control.

## 12.4 Database Connections

Reuse cached MongoDB connections within the serverless runtime where possible to avoid opening a new connection on every request. Set connection limits and timeouts appropriate to Vercel execution.

# 13. Security Considerations

- Enforce wedding-level authorization on every protected operation.

- Use HTTPS and Secure, HttpOnly, appropriately configured SameSite cookies.

- Protect state-changing cookie-authenticated requests against CSRF using an appropriate same-site/origin strategy.

- Hash passwords with Argon2id; never store plaintext passwords.

- Keep Cloudinary upload signatures scoped to generated public IDs, authenticated delivery, and allowed image formats; never expose the API secret.

- Use Cloudinary's authenticated delivery and authorize gallery access in application services before returning image data or downloads.

- Use high-entropy, expiring, revocable invitation and gallery tokens; avoid storing raw tokens where feasible.

- Validate uploaded file size and allowed content types; do not trust browser-supplied MIME types alone.

- Rate-limit sensitive public endpoints such as login, RSVP, and guest upload authorization.

- Keep secrets out of source control and logs.

- Apply Google Places attribution and data-use requirements.

# 14. Logging and Operations

V1 uses basic application logs and Vercel runtime logs. No separate external monitoring/logging service (such as Datadog, New Relic, or Sentry) is included in the approved V1 approach.

Log request failures, integration errors, and important operational outcomes with correlation identifiers where practical. Do not log passwords, cookies, JWTs, raw invitation tokens, or private gallery tokens.

# 15. Scalability and Future Evolution

The modular monolith is sufficient for the expected V1 scope and keeps deployment and debugging straightforward. Scale the application and managed database before splitting modules into services.

- Introduce a durable email queue only if volume or delivery requirements exceed synchronous batch sending.

- Add image processing/variants only if product requirements justify the added complexity.

- Add richer roles/permissions only when collaboration requirements become more granular.

- Consider geospatial indexes if location-based vendor discovery is added.

- Consider service extraction only when a module has independent scaling, ownership, or deployment needs.

# 16. Open Technical Decisions Before Implementation

| Decision | Current direction / follow-up |
| --- | --- |
| JWT lifecycle | Finalize access-token expiry, refresh strategy, rotation, and revocation. |
| Gallery access tokens | Implemented as one HMAC-signed, revocable link per wedding; guest visibility is album-scoped. Previously issued Cloudinary URLs are not individually revocable. |
| Upload byte-limit enforcement | Keep direct uploads. The selected Cloudinary Free plan has a 10 MB maximum image size, matching the app cap and enforced by Cloudinary before storage. This is a plan limit, not a per-request signature field or a separately adjustable account setting; verify it again if the Cloudinary plan changes. |
| Resend batch behavior | Confirm current provider batch limits, retry policy, and minimal delivery tracking. |
| API response contract | Define common success/error payloads and endpoint naming in the API Specification. |
| MongoDB schema | Finalize document structures, references, indexes, and delete behavior in the Database Design Document. |
| Public website routing | Choose stable public wedding slug/token rules and collision handling. |

# 17. Conclusion

The current V1 architecture for Make My Marriage is a Next.js and TypeScript modular monolith deployed on Vercel, backed by MongoDB Atlas and Mongoose. It uses custom email/password authentication, Zod validation, Cloudinary for authenticated gallery image storage and delivery, Resend for email delivery, Google Places for vendor discovery, and YouTube embeds for livestreaming. The design avoids microservices, dedicated queues, and infrastructure not required by V1.

# Appendix A — Key Architecture Decisions

| Area | Decision |
| --- | --- |
| Architecture | Modular Monolith |
| Framework/runtime | Next.js / Node.js |
| Language | TypeScript |
| Routing | Next.js App Router |
| Backend API | Next.js Route Handlers / REST |
| Hosting | Vercel |
| Database | MongoDB Atlas |
| ODM | Mongoose (proposed implementation choice) |
| Validation | Zod |
| Authentication | Custom email/password; no Better Auth or Auth.js |
| Signup verification | No email verification in V1 |
| Session | JWT in secure HTTP-only cookie; lifecycle details open |
| Image storage and delivery | Cloudinary authenticated image assets |
| Image handling | JPG/PNG/WebP; direct signed upload; 10 MB post-upload validation; no transformation pipeline |
| Gallery | Private, unique-link access |
| Email | Resend Batch API; small batches; no separate queue |
| Vendor discovery | Google Places API |
| Logging | Basic application/Vercel logs only |
