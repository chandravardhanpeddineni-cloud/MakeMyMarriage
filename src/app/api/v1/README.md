# REST API v1

Keep handlers focused on HTTP input/output: validate with Zod, authenticate where required, call the owning domain service, and return the agreed response shape. Business rules and Mongoose queries belong in the owning feature service.

Current endpoints:

- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/weddings`
- `PATCH /api/v1/weddings`

Wedding-scoped handlers must rely on server-side membership checks; a client-supplied `weddingId` is never authorization.
