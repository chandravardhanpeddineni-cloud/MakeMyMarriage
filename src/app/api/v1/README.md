# REST API v1

Add a Route Handler here only when its feature service exists. Keep handlers focused on HTTP input/output: authenticate where required, validate with Zod, call the owning domain service, and return the agreed response shape. Do not put business rules or Mongoose queries directly in route handlers.

Wedding-scoped handlers must rely on server-side membership checks; a client-supplied `weddingId` is never authorization. No example endpoints are included until the API contract is finalized.
