**

MAKE MY MARRIAGE**

# Database Design Document

MongoDB Atlas + Mongoose  |  Version 1.0  |  December 2026

V1 logical data model, collections, relationships, indexes, and data-access rules.

# Document Control

| Field | Value |
| --- | --- |
| Product | Make My Marriage |
| Document | Database Design Document |
| Version | 1.0 |
| Status | Proposed V1 baseline — assumptions require confirmation |
| Database | MongoDB Atlas |
| ODM | Mongoose |

# 1. Purpose and Design Principles

This document translates the approved V1 product scope and System Architecture Document into MongoDB collections, document structures, references, indexes, and data-access rules. It is an implementation baseline, not a claim that every proposed field has already been product-approved.

- Keep the schema aligned with V1; do not model excluded features.

- Treat each wedding as the tenant boundary for wedding-scoped data.

- Use references for independently managed entities and embedded objects for small, tightly coupled data.

- Store only required product data; avoid speculative fields.

- Enforce authorization in server-side services, never by trusting client-supplied IDs.

- Store secrets as hashes where possible; never persist raw invite or gallery tokens.

# 2. Scope and Assumptions

## 2.1 Included Domains

- Users and authentication

- Weddings and member collaboration

- Events and tasks

- Guest directory, digital invitations, and RSVP

- Saved vendors and vendor discovery references

- Expenses

- Public wedding website configuration

- Private galleries and upload metadata

- Member invitation links

## 2.2 V1 Constraints

- One wedding membership per registered user in V1.

- One Owner and multiple Members per wedding.

- Guests do not create application accounts.

- No household hierarchy or per-family-member RSVP model.

- Gallery images are uploaded directly to Cloudinary with `authenticated` delivery; binary data and Cloudinary credentials stay outside MongoDB. The app accepts JPG/PNG/WebP images up to 10 MB and validates the actual Cloudinary asset size after upload. The selected Cloudinary Free plan's server-side maximum image size is 10 MB, matching the app cap and rejecting oversized images before storage. This plan limit cannot be bound to an individual upload signature and must be rechecked if the account plan changes.
- Gallery access is one unlisted, revocable wedding link. Only albums explicitly shared by the couple appear to guests; guest uploads are not in this increment.

- Google Places supports discovery; selected vendors are saved in the app database.

- No budget caps, split expenses, installments, vendor booking, or payments.

## 2.3 Assumptions to Confirm

| ID | Proposed assumption | Impact |
| --- | --- | --- |
| A1 | A guest record represents one invitee or invited party, not a household hierarchy. | Keeps guest model within V1 exclusions. |
| A2 | One consolidated RSVP per guest/invitation unless event-specific RSVP is required. | Changes RSVP uniqueness and schema. |
| A3 | An invitation may cover one or more wedding events. | Determines invitation.eventIds. |
| A4 | Member invitations are separate from guest invitations. | Different security and lifecycle. |
| A5 | One active public website slug and predefined theme per wedding. | Avoids custom domains/site builder. |
| A6 | A wedding has one guest-view gallery link; albums opt into guest visibility. | Album sharing and gallery-link state determine public visibility. |

# 3. Collection Overview

| Collection | Purpose | Scope |
| --- | --- | --- |
| users | Registered accounts and profile | Global |
| weddings | Wedding workspace and settings | Owner |
| weddingMembers | Owner/member membership | Wedding + user |
| weddingInvites | Invites to join a wedding | Wedding |
| events | Wedding events | Wedding |
| tasks | Planning tasks | Wedding |
| guests | Guest/invitee directory | Wedding |
| invitations | Digital guest invitations and delivery state | Wedding |
| rsvps | Guest response records | Wedding |
| vendors | Saved vendor records | Wedding |
| expenses | Expense records | Wedding |
| weddingWebsites | Public website configuration | Wedding |
| weddingGalleryAlbums | Wedding gallery albums | Wedding |
| weddingGalleryPhotos | Authenticated Cloudinary asset metadata | Wedding + album |

# 4. Relationship Model

Conceptual relationships:

User 1 — 0..1 WeddingMembership — 1 Wedding

Wedding 1 — N Events, Tasks, Guests, Invitations, RSVPs, Vendors, Expenses, Galleries

Wedding 1 — 0..1 Website

Wedding 1 — N WeddingInvites

Guest 1 — N RSVPs; Invitation 1 — N RSVPs (depending on RSVP granularity)

Wedding 1 — N WeddingGalleryAlbums — N WeddingGalleryPhotos

Wedding 1 — 0..1 guest gallery link (enabled flag and per-wedding signing secret)

MongoDB does not enforce relational foreign keys. The application must verify referenced document existence and wedding ownership before mutations.

# 5. Collection Design

## 5.1 users

Registered bride/groom and family-member accounts. Guests are not stored here.

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| email | String | Required, lowercase/normalized, unique |
| passwordHash | String | Required Argon2id hash; never returned by API |
| firstName | String | Required |
| lastName | String | Optional |
| phone | String | Optional; normalize if collected |
| avatarKey | String | Optional storage key/reference |
| createdAt, updatedAt | Date | Mongoose timestamps |

Example: { _id, email, passwordHash, firstName, lastName?, phone?, avatarKey?, createdAt, updatedAt }

## 5.2 weddings

Represents the shared wedding workspace. The Owner should also have a weddingMembers record with role OWNER so authorization uses one consistent membership model.

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| name | String | Required wedding/couple display name |
| ownerUserId | ObjectId | Required reference to users |
| weddingDate | Date | Optional |
| timezone | String | IANA timezone recommended for event display |
| location | Object | Optional structured location |
| status | String | ACTIVE or ARCHIVED |
| createdAt, updatedAt | Date | Mongoose timestamps |

location: { name?, formattedAddress?, city?, state?, country?, latitude?, longitude?, landmark? }

## 5.3 weddingMembers

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required reference |
| userId | ObjectId | Required reference |
| role | String | OWNER, ADMIN, MANAGER, or legacy MEMBER |
| joinedAt | Date | Required |
| createdAt, updatedAt | Date | Timestamps |

Recommended indexes: unique { userId: 1 } to enforce one wedding per user in V1, and unique { weddingId: 1, userId: 1 } to prevent duplicate membership. Remove the global userId uniqueness rule if multi-wedding membership is introduced later.

## 5.4 weddingInvites

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| invitedByUserId | ObjectId | Required |
| email | String | Required, normalized |
| role | String | ADMIN or MANAGER assigned on acceptance |
| tokenHash | String | Hash of high-entropy invite token |
| status | String | PENDING, ACCEPTED, REVOKED, EXPIRED |
| deliveryStatus | String | PENDING, SENT, FAILED |
| emailId | String | Optional Resend message identifier |
| expiresAt | Date | Required |
| acceptedByUserId | ObjectId | Optional |
| acceptedAt | Date | Optional |
| createdAt, updatedAt | Date | Timestamps |

On acceptance, validate expiry/status and account-email rules, create membership, and mark the invite accepted. Ensure the user is not already a member of another wedding.

Recommended indexes: unique `{ tokenHash: 1 }` and unique `{ weddingId: 1, email: 1 }` for records whose status is `PENDING`. Invitation tokens are high-entropy bearer secrets; store only their SHA-256 hash and expire invitations after seven days.

## 5.5 events

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| name | String | Required |
| eventType | String | CEREMONY or CUSTOM |
| date | String | Required ISO calendar date (`YYYY-MM-DD`) |
| startTime | String | Required local time (`HH:mm`) |
| endTime | String | Optional local time after startTime |
| timeZone | String | Required IANA timezone for the event |
| venue | String | Optional |
| address | String | Optional |
| description | String | Optional |
| dressCode | String | Optional |
| status | String | ACTIVE or ARCHIVED |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Store the event's local calendar date and times with its IANA timezone so they remain stable across browsers. Scope all event access by weddingId.

## 5.6 tasks

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| title | String | Required |
| description | String | Optional |
| status | String | TODO, IN_PROGRESS, COMPLETED |
| priority | String | LOW, MEDIUM, HIGH |
| dueDate | String | Optional ISO calendar date (`YYYY-MM-DD`), stored without a time component |
| assignedToUserId | ObjectId | Optional; must be wedding member |
| eventId | ObjectId | Optional reference to event |
| createdByUserId | ObjectId | Required |
| completedAt | Date | Optional |
| createdAt, updatedAt | Date | Timestamps |

Store the due date as an ISO calendar date so it stays on the date selected by the user across browser and server time zones. Only assign users and link events that belong to the same wedding. Members can update the status of tasks assigned to them; Owners, Admins, and Managers can manage any task in the workspace.

## 5.7 guests

Stores invitees without application accounts. A record represents one invitee or invited party; V1 does not introduce household hierarchies or per-family-member RSVP records.

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| name | String | Required; individual or family-group label |
| email | String | Optional, normalized |
| phone | String | Optional |
| maxPartySize | Number | Required positive integer, capped at 50 |
| eventIds | Array<ObjectId> | Optional references to events in the same wedding |
| notes | String | Optional |
| rsvpStatus | String | PENDING, ACCEPTED, DECLINED; defaults to PENDING |
| rsvpPartySize | Number | Optional; accepted headcount, at most maxPartySize |
| rsvpMessage | String | Optional public response note, maximum 1,000 characters |
| rsvpRespondedAt | Date | Optional time the latest public response was saved |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Do not make email unique within a wedding: family members may share an email, and some invitees may have no email.
Each record represents one invitee or family group rather than separate household members. V1 derives a stable signed public RSVP token from the guest ID and the server JWT_SECRET; raw tokens are not stored. The guest record holds the latest consolidated RSVP, so there is no separate RSVP collection in this increment. Rotating JWT_SECRET invalidates existing guest links. Email delivery, invitation history, bulk sharing, and reminders remain future work.

## 5.8 invitations

Future collection for tracking invitation delivery and history. V1 link sharing does not create a stored Invitation record or send email.

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| guestId | ObjectId | Required reference to guests |
| eventIds | Array<ObjectId> | Optional event references in same wedding |
| publicTokenHash | String | Optional hash for invitation link token |
| deliveryStatus | String | DRAFT, QUEUED, SENT, FAILED |
| sentAt | Date | Optional |
| providerMessageId | String | Optional Resend identifier |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Store token hashes, not raw access tokens. Ensure all eventIds and guestId belong to the same wedding.

## 5.9 rsvps

Future collection if RSVP history or per-event responses are needed. V1 stores one latest consolidated response on the guest record; if responses move here, confirm whether they are per guest or per event before adding uniqueness rules.

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| guestId | ObjectId | Required |
| invitationId | ObjectId | Required |
| response | String | PENDING, ACCEPTED, DECLINED |
| partySizeConfirmed | Number | Optional; <= maxPartySize on the guest record |
| message | String | Optional |
| respondedAt | Date | Optional |
| createdAt, updatedAt | Date | Timestamps |

For consolidated RSVP, unique index { invitationId: 1 }. For event-specific RSVP, add eventId and use unique { invitationId: 1, eventId: 1 }.

## 5.10 vendors

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| name | String | Required |
| category | String | Optional |
| phone, email, website | String | Optional contact fields |
| location | String | Optional address/location entered by a workspace member |
| googlePlaceId | String | Optional Google Place ID; omitted for manual vendors; the only Google Places field persisted |
| notes | String | Optional, entered by a workspace member |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Manual vendor entry works without a Google Place ID. Vendor name, category, contact details, location, and notes are entered by workspace members. Google Places search data is displayed transiently with attribution and is not copied into the vendor record; only the Place ID may be retained to link back to Google Maps.

## 5.11 expenses

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| title | String | Required, trimmed, 2–160 characters |
| amount | Number | Required positive total amount |
| amountPaid | Number | Required, zero or greater, no more than amount; defaults to zero |
| currency | String | Required three-letter currency code; currently selected from the supported UI currency list |
| category | String | Required; Venue, Catering, Photography, Floral & Decor, Attire & Beauty, Entertainment, Transportation, Accommodation, Invitations & Stationery, or Other |
| vendorId | ObjectId | Optional reference to a vendor in the same wedding |
| paymentStatus | String | Required: UNPAID, PARTIALLY_PAID, or PAID; must agree with amountPaid and amount |
| expenseDate | String | Required ISO calendar date (`YYYY-MM-DD`) |
| notes | String | Optional, maximum 1,200 characters |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

The UI derives the paid total from `amountPaid` and the outstanding total from `amount - amountPaid`, grouped by currency. A partially paid record requires a positive amountPaid smaller than its total; a paid record requires amountPaid to equal the total, and an unpaid record requires zero. This is a current balance field, not a payment transaction ledger. V1 does not include budget caps, split payments, installments, receipt attachments, or transaction history. Mutations are limited to Owners, Admins, and Managers; all reads and vendor references are scoped to the active wedding.

## 5.12 weddingWebsites

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required, unique |
| slug | String | Required, globally unique public route; generated from the wedding name and a stable wedding ID suffix |
| published | Boolean | Required, defaults false; unpublished pages expose no wedding data publicly |
| themeKey | String | Required enum: `CLASSIC_EDITORIAL`, `CONTEMPORARY_MINIMAL`, `INDIAN_CELEBRATION` |
| welcomeMessage | String | Optional, max 800 characters |
| eventIds | ObjectId[] | Selected events from this wedding; public route displays selected active events only |
| heroPhotoId | ObjectId | Optional selected photo from this wedding's gallery; public route exposes only this explicitly selected image |
| heroPhotoPosition.x, heroPhotoPosition.y | Number | Optional integer crop position from 0–100 on each axis; editor preview and public page use the same saved framing |
| livestream.title | String | Optional, 2–120 characters when configured |
| livestream.youtubeVideoId | String | Optional validated 11-character YouTube video ID |
| livestream.eventId | ObjectId | Optional same-wedding event reference |
| livestream.visible | Boolean | Required when configured; controls display of the livestream section on the public route |
| createdAt, updatedAt | Date | Timestamps |

The editor supports three predefined themes and publishes only the couple's saved wedding details, welcome message, selected active events, and the explicitly selected hero photo. A shared gallery link appears only when gallery sharing is enabled; the public site does not expose every gallery image. The livestream section appears only when configured and visible. Stream URLs are parsed and only the YouTube video ID is stored. Never store executable HTML or scripts. V1 does not include custom domains, arbitrary page sections, or an RSVP form on the generic website; RSVP remains on the guest-specific invitation link.

## 5.13 weddingGalleryAlbums

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| name | String | Required, 2–100 characters |
| description | String | Optional, max 600 characters |
| eventId | ObjectId | Optional same-wedding event reference |
| sharedWithGuests | Boolean | Default false |
| coverPhotoId | ObjectId | Optional photo in the same album |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Owners, Admins, and Managers manage albums. Members can browse. Event IDs and cover-photo IDs must resolve within the same wedding and album.

## 5.14 weddingGalleryPhotos

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| albumId | ObjectId | Required same-wedding album reference |
| publicId | String | Required Cloudinary public ID |
| version | Number | Required Cloudinary asset version |
| format | String | `jpg`, `jpeg`, `png`, or `webp` |
| width, height | Number | Positive image dimensions |
| bytes | Number | 1 byte–10 MB |
| caption | String | Optional, max 240 characters |
| uploadedByUserId | ObjectId | Required registered member |
| createdAt, updatedAt | Date | Timestamps |

Images use Cloudinary's `authenticated` delivery type. Signed delivery URLs are generated server-side; never store or return the API secret.

## 5.15 Wedding gallery sharing fields

| Field | Type | Rules |
| --- | --- | --- |
| galleryShareEnabled | Boolean | Default false; immediately gates guest access |
| galleryShareSecret | String | Random per-wedding signing secret; server-only, excluded from default projections |

The guest token is derived as `<weddingId>.<HMAC-SHA256(weddingId, galleryShareSecret)>`; the raw token is not persisted. The public route verifies the signature and enabled state, then returns only guest-shared albums. Disabling the link immediately closes the public page. Replacing the per-wedding secret can rotate the link.

# 6. Index Design

| Collection | Index | Purpose |
| --- | --- | --- |
| users | { email: 1 } unique | Login lookup and duplicate prevention |
| weddingMembers | { userId: 1 } unique | One wedding per user in V1 |
| weddingMembers | { weddingId: 1, userId: 1 } unique | Prevent duplicate membership |
| weddingInvites | { tokenHash: 1 } unique | Invite token lookup |
| events | { weddingId: 1 } | Wedding-scoped event access |
| events | { weddingId: 1, date: 1, startTime: 1 } | Chronological event listing |
| tasks | { weddingId: 1 } | Wedding-scoped task access |
| tasks | { weddingId: 1, status: 1, dueDate: 1 } | Task filtering and due dates |
| tasks | { weddingId: 1, assignedToUserId: 1, status: 1 } | Tasks by assignee and status |
| guests | { weddingId: 1 } | Wedding-scoped guest access |
| guests | { weddingId: 1, name: 1 } | Guest list sorting |
| guests | { weddingId: 1, rsvpStatus: 1 } | Guest RSVP-status filtering |
| guests | { weddingId: 1, eventIds: 1 } | Guest event filtering |
| vendors | { weddingId: 1, category: 1, name: 1 } | Wedding-scoped list, category filter, and sorting |
| vendors | { weddingId: 1, googlePlaceId: 1 } unique, partial where googlePlaceId is a string | Prevent saving the same Google place twice in one wedding |
| expenses | { weddingId: 1, expenseDate: -1, createdAt: -1 } | Wedding-scoped expenses, newest date first |
| expenses | { weddingId: 1, category: 1, expenseDate: -1 } | Filter expenses by category and date |
| expenses | { weddingId: 1, vendorId: 1, expenseDate: -1 } | Filter expenses by vendor and date |
| expenses | { weddingId: 1, paymentStatus: 1, expenseDate: -1 } | Filter expenses by payment status and date |
| weddingWebsites | { slug: 1 } unique; { weddingId: 1 } unique | Public slug and one website |
| weddingGalleryAlbums | { weddingId: 1, createdAt: -1 } | List albums newest first |
| weddingGalleryAlbums | { weddingId: 1, sharedWithGuests: 1, createdAt: -1 } | List albums for guest gallery |
| weddingGalleryPhotos | { weddingId: 1, albumId: 1, createdAt: -1 } | List album images newest first |
| weddingGalleryPhotos | { publicId: 1 } unique | Prevent duplicate Cloudinary assets |

TTL indexes should only be used where automatic deletion is safe. For records whose status/history matters, mark expired/revoked rather than deleting them automatically.

# 7. Data Integrity and Validation

- Every wedding-scoped document must include weddingId.

- Verify referenced documents belong to the same wedding before writes.

- Only wedding members may access private wedding data; owner-only actions require role checks.

- Task assignees must be members of the same wedding.

- If stored invitation records are added later, their guest and event references must belong to the same wedding.

- Public RSVP writes must resolve a valid signed guest link and enforce the guest's current maximum party size. V1 stores the latest response on the guest record.

- Expense vendor references, gallery event references, photo records, and cover photos must belong to the same wedding; cover photos must also belong to their album.

- Guest gallery reads must verify the signed wedding token, enabled flag, and per-album guest-sharing setting.

- Normalize emails before lookup and uniqueness checks.

- Validate at API boundaries with Zod and use Mongoose validation as a second layer.

# 8. Deletion and Lifecycle

- Prefer archiving a wedding workspace over immediate cascading deletion.

- On member removal, deactivate membership and revoke outstanding member invitations as appropriate.

- Decide whether guest invitation/RSVP history must be retained before deleting a guest.

- When deleting an upload, update metadata and remove the Cloudinary asset through an authorized cleanup operation.

- Disabling a gallery link must stop public page access immediately; guest upload links are not part of this version.

- Define a deliberate wedding deletion workflow covering child collections and Cloudinary assets.

Use MongoDB transactions for multi-document operations that require atomic consistency, such as accepting a member invitation and creating membership, where supported by the Atlas deployment.

# 9. Security and Privacy

- Never trust client-provided weddingId, userId, guestId, galleryId, or objectKey without server-side authorization.

- Never expose passwordHash, tokenHash, raw JWTs, invitation tokens, gallery signing secrets, or Cloudinary API secrets in API responses.

- Generate high-entropy random tokens and persist only their hashes.

- Use Cloudinary's authenticated delivery for private gallery assets and authorize access through the application before issuing signed delivery URLs.

- Validate signed upload completion with Cloudinary's Admin API, enforce image formats and the 10 MB stored-photo limit, and restrict upload signing to authorized workspace roles. The Cloudinary Free plan's maximum image-size allowance provides the provider-side pre-storage cap; presets and signatures do not provide a per-file byte ceiling.

- Avoid logging guest contact details unless operationally necessary.

- Keep Cloudinary API credentials server-side and use least-privilege MongoDB credentials.

# 10. Representative Query Patterns

| Use case | Query strategy |
| --- | --- |
| Load user's wedding | Find weddingMembers by userId, then load wedding |
| Dashboard events | Find events by weddingId sorted by date and startTime |
| Open tasks | Find tasks by weddingId and status, sorted by dueDate |
| Guest list | Find guests by weddingId sorted by name |
| Invitation lookup | Resolve token securely, then verify invitation/guest/wedding relationship |
| Submit RSVP | Validate invitation and guest; upsert/insert according to unique RSVP rule |
| Gallery albums | Find weddingGalleryAlbums by weddingId sorted newest first; load photos by albumId |
| Guest gallery | Verify the per-wedding signed link, then find shared albums and their photos |
| Public wedding website | Find weddingWebsites by unique slug; return no wedding data unless published and the wedding is active; then expose only selected active events, the explicitly selected hero photo, enabled gallery link, and visible livestream |

# 11. Mongoose Implementation Guidance

- Keep one model/schema per collection, organized inside its domain module.

- Enable timestamps on operational schemas.

- Use enums and required constraints for stable fields.

- Use lean() for read-only queries where document methods are unnecessary.

- Avoid unbounded embedded arrays for guests, tasks, uploads, and invitations.

- Use explicit projections so sensitive fields are never returned accidentally.

- Create indexes through controlled deployment/migration steps.

- Reuse MongoDB connections in the Vercel runtime rather than reconnecting on every request.

# 12. Open Decisions Before Schema Freeze

| Decision | Recommended direction | Impact |
| --- | --- | --- |
| RSVP granularity | One consolidated RSVP per invitation unless event-level responses are needed. | Changes RSVP fields and unique index. |
| Guest party size | Confirm whether one guest record can represent multiple invitees. | Changes guest and RSVP fields. |
| Invitation coverage | Confirm whether one invitation can cover multiple events. | Determines eventIds array. |
| Member invite matching | Prefer acceptance by invited email; define secure alternate flow if needed. | Account linking and access control. |
| Gallery image-link expiry | Use authenticated delivery; add short-lived token delivery if immediate expiry of previously copied image URLs becomes necessary. | Cloudinary delivery configuration and cache behavior. |
| Website content | Confirm exact predefined-theme sections. | Content schema/versioning. |
| Currency | V1 supports a curated multi-currency list; dashboard totals remain grouped by currency. | Add or remove currencies from the form's supported list when requirements change. |

# 13. Recommended Implementation Order

1. Implement users, weddings, and weddingMembers; enforce tenant isolation and one-wedding-per-user.

1. Implement weddingInvites and secure member join flow.

1. Implement events and tasks.

1. Confirm RSVP granularity, then implement guests, invitations, and RSVPs.

1. Implement the remaining approved product features; Vendors and Expenses are implemented.

1. Implement website configuration and public slug resolution.

1. Implement weddingGalleryAlbums, weddingGalleryPhotos, Cloudinary authenticated delivery, and the revocable guest-view link.

1. Add indexes and cross-wedding access integration tests before production.

# 14. Conclusion

This proposed V1 model organizes data around the wedding workspace as the tenant boundary. It separates registered users from guest records, models Owner/Member collaboration explicitly, stores Cloudinary asset metadata rather than image binaries, and separates member invitations from guest invitations and gallery access links. Confirm the open product decisions—especially RSVP granularity, guest party size, invitation event coverage, gallery link permissions, and currency—before freezing schemas and implementing APIs.
