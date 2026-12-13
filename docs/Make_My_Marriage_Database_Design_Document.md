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

- Private gallery; original images stored in Cloudflare R2.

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
| A6 | Gallery access links are scoped to VIEW or UPLOAD permissions. | Supports private access and guest uploads. |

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
| galleries | Private gallery metadata | Wedding |
| galleryAccessLinks | Scoped private gallery links | Wedding |
| galleryUploads | R2 object metadata | Wedding + gallery |

# 4. Relationship Model

Conceptual relationships:

User 1 — 0..1 WeddingMembership — 1 Wedding

Wedding 1 — N Events, Tasks, Guests, Invitations, RSVPs, Vendors, Expenses, Galleries

Wedding 1 — 0..1 Website

Wedding 1 — N WeddingInvites

Guest 1 — N RSVPs; Invitation 1 — N RSVPs (depending on RSVP granularity)

Gallery 1 — N GalleryUploads and GalleryAccessLinks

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
| location | Object | Optional structured location |
| googlePlaceId | String | Optional Google Places ID |
| notes | String | Optional |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Manual vendor entry must work without a Google Place ID. Follow Google Places attribution and applicable data storage/use requirements.

## 5.11 expenses

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| title | String | Required |
| amount | Number | Required non-negative; consider integer minor units |
| currency | String | ISO 4217; confirm INR-only vs multi-currency |
| category | String | Optional |
| vendorId | ObjectId | Optional vendor reference |
| paidByUserId | ObjectId | Optional member reference |
| expenseDate | Date | Optional |
| notes | String | Optional |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

V1 records expenses only; do not add budget caps, split payments, installments, or payment transactions.

## 5.12 weddingWebsites

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required, unique |
| slug | String | Required, globally unique public route |
| themeKey | String | Required predefined theme key |
| isPublished | Boolean | Default false |
| content | Object | Bounded, versioned configuration for supported page sections |
| createdAt, updatedAt | Date | Timestamps |

Do not store arbitrary executable HTML or scripts. Validate content against a versioned Zod schema.

## 5.13 galleries

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| name | String | Required |
| description | String | Optional |
| visibility | String | PRIVATE in V1 |
| createdByUserId | ObjectId | Required |
| createdAt, updatedAt | Date | Timestamps |

Keep gallery metadata separate from access credentials. Store R2 object metadata in galleryUploads, not image binary data in MongoDB.

## 5.14 galleryAccessLinks

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| galleryId | ObjectId | Required |
| tokenHash | String | Hash of random token |
| permissions | Array<String> | VIEW and/or UPLOAD |
| status | String | ACTIVE, REVOKED, EXPIRED |
| expiresAt | Date | Optional or required by link policy |
| createdByUserId | ObjectId | Optional |
| createdAt | Date | Timestamp |

Use separate view and upload links if audiences/permissions differ. Validate token, scope, expiry, and revocation on every request.

## 5.15 galleryUploads

| Field | Type | Rules |
| --- | --- | --- |
| _id | ObjectId | Primary key |
| weddingId | ObjectId | Required |
| galleryId | ObjectId | Required |
| uploadedByUserId | ObjectId | Optional; null for guest uploads |
| uploadedViaLinkId | ObjectId | Optional galleryAccessLinks reference |
| objectKey | String | Required private R2 object key |
| originalFileName | String | Optional sanitized display name |
| contentType | String | Validated allowlist |
| sizeBytes | Number | Positive integer within configured limit |
| status | String | PENDING, AVAILABLE, FAILED, DELETED |
| createdAt, updatedAt | Date | Timestamps |

The delivery layer must authorize access before returning an image. Do not expose a public R2 URL that bypasses gallery permissions.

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
| vendors | { weddingId: 1, category: 1 } | Vendor filtering |
| expenses | { weddingId: 1, expenseDate: -1 } | Expense listing |
| weddingWebsites | { slug: 1 } unique; { weddingId: 1 } unique | Public slug and one website |
| galleries | { weddingId: 1 } | List galleries |
| galleryAccessLinks | { tokenHash: 1 } unique; { galleryId: 1, status: 1 } | Validate/manage access links |
| galleryUploads | { galleryId: 1, createdAt: -1 } | List gallery images |

TTL indexes should only be used where automatic deletion is safe. For records whose status/history matters, mark expired/revoked rather than deleting them automatically.

# 7. Data Integrity and Validation

- Every wedding-scoped document must include weddingId.

- Verify referenced documents belong to the same wedding before writes.

- Only wedding members may access private wedding data; owner-only actions require role checks.

- Task assignees must be members of the same wedding.

- If stored invitation records are added later, their guest and event references must belong to the same wedding.

- Public RSVP writes must resolve a valid signed guest link and enforce the guest's current maximum party size. V1 stores the latest response on the guest record.

- Expense vendor references and gallery upload references must belong to the same wedding.

- Gallery links must be active, unexpired, and carry the requested permission.

- Normalize emails before lookup and uniqueness checks.

- Validate at API boundaries with Zod and use Mongoose validation as a second layer.

# 8. Deletion and Lifecycle

- Prefer archiving a wedding workspace over immediate cascading deletion.

- On member removal, deactivate membership and revoke outstanding member invitations as appropriate.

- Decide whether guest invitation/RSVP history must be retained before deleting a guest.

- When deleting an upload, update metadata and remove the R2 object through an authorized cleanup operation.

- Revoking a gallery link must take effect immediately; do not rely only on expiry.

- Define a deliberate wedding deletion workflow covering child collections and R2 objects.

Use MongoDB transactions for multi-document operations that require atomic consistency, such as accepting a member invitation and creating membership, where supported by the Atlas deployment.

# 9. Security and Privacy

- Never trust client-provided weddingId, userId, guestId, galleryId, or objectKey without server-side authorization.

- Never expose passwordHash, tokenHash, raw JWTs, invitation tokens, or gallery tokens in API responses.

- Generate high-entropy random tokens and persist only their hashes.

- Keep the R2 bucket private and authorize image delivery through the Cloudflare Worker path.

- Limit guest upload endpoints by token scope, expiry, file type, file size, and rate.

- Avoid logging guest contact details unless operationally necessary.

- Use least-privilege MongoDB and R2 credentials.

# 10. Representative Query Patterns

| Use case | Query strategy |
| --- | --- |
| Load user's wedding | Find weddingMembers by userId, then load wedding |
| Dashboard events | Find events by weddingId sorted by date and startTime |
| Open tasks | Find tasks by weddingId and status, sorted by dueDate |
| Guest list | Find guests by weddingId sorted by name |
| Invitation lookup | Resolve token securely, then verify invitation/guest/wedding relationship |
| Submit RSVP | Validate invitation and guest; upsert/insert according to unique RSVP rule |
| Gallery images | Find AVAILABLE galleryUploads by galleryId sorted newest first |
| Public website | Find weddingWebsites by unique slug and require isPublished |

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
| Gallery link types | Confirm separate view/upload links and expiry policy. | Access-link scopes and UI. |
| Website content | Confirm exact predefined-theme sections. | Content schema/versioning. |
| Currency | Confirm INR-only or multi-currency. | Expense schema and UI. |

# 13. Recommended Implementation Order

1. Implement users, weddings, and weddingMembers; enforce tenant isolation and one-wedding-per-user.

1. Implement weddingInvites and secure member join flow.

1. Implement events and tasks.

1. Confirm RSVP granularity, then implement guests, invitations, and RSVPs.

1. Implement vendors and expenses.

1. Implement website configuration and public slug resolution.

1. Implement galleries, access links, R2 upload metadata, and private image authorization.

1. Add indexes and cross-wedding access integration tests before production.

# 14. Conclusion

This proposed V1 model organizes data around the wedding workspace as the tenant boundary. It separates registered users from guest records, models Owner/Member collaboration explicitly, stores R2 object metadata rather than image binaries, and separates member invitations from guest invitations and gallery access links. Confirm the open product decisions—especially RSVP granularity, guest party size, invitation event coverage, gallery link permissions, and currency—before freezing schemas and implementing APIs.
