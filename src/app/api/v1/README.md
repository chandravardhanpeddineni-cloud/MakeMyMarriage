# REST API v1

Keep handlers focused on HTTP input/output: validate with Zod, authenticate where required, call the owning domain service, and return the agreed response shape. Business rules and Mongoose queries belong in the owning feature service.

Current endpoints:

- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/weddings`
- `PATCH /api/v1/weddings`
- `POST /api/v1/weddings/invitations`
- `DELETE /api/v1/weddings/invitations/:invitationId`
- `PATCH /api/v1/weddings/members/:memberId`
- `DELETE /api/v1/weddings/members/:memberId`
- `POST /api/v1/invites/:token/accept`

Wedding-scoped handlers must rely on server-side membership checks; a client-supplied `weddingId` is never authorization.
