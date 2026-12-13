# Project Status

Last updated: 2026-12-13

This file tracks major project milestones. Completed UI or scaffold work does not imply that its backend, authorization, or production workflow is implemented.

## Completed

### Project scaffold

- Established the Next.js modular monolith structure, shared UI foundations, route groups, and placeholder routes for the planned product areas.
- Added baseline architecture and database design documents under `docs/`.
- **Status:** Scaffold complete; application features and data flows remain to be implemented.

### Marketing homepage

- Built the homepage at `/` with a responsive editorial hero, illustrative wedding dashboard, planning approach comparison, six product preview sections, workspace overview, how-it-works steps, wedding theme previews, privacy information, FAQ, and a full-width signup call to action.
- Reworked the page structure, navigation, and expanded footer to align with the Stitch “Luxury Wedding Planning Landing Page” design. Replaced the previous celebration photo strip with Stitch's private gallery collage and removed the livestream promotion.
- The four-image collage uses the existing local Haldi, Mehendi, and reception photos plus Stitch's couple portrait image.
- The private gallery product preview now also displays the Haldi and Mehendi photos, replacing the empty image placeholders.
- Dashboard figures and sample guest, expense, member, event, and theme content are illustrative UI examples, not live wedding data or verified claims. Several product preview areas link to features whose full workflows are still in progress or not implemented.
- **Status:** Marketing homepage UI updated; the sample product previews are not backend-integrated.

### Account and first wedding workspace onboarding

- Added email/password signup and login with Argon2id password hashes and signed, HTTP-only session cookies.
- Added transactional wedding workspace and Owner membership creation, enforcing one workspace membership per account.
- Protected dashboard routes and connected the signup, login, workspace setup, dashboard, and logout flow.
- **Status:** Feature implemented. Requires a configured MongoDB Atlas URI and a random `JWT_SECRET` of at least 32 bytes to run. Family invite acceptance remains a follow-on feature.
- **Verification:** Project owner confirms testing and code review are complete.

### Stitch-aligned login page

- Reworked the shared auth layout to match the Stitch login composition: wedding photo card and editorial copy on the left, centered login form card on the right, and a stacked mobile layout.
- Uses the local Stitch-exported couple photograph so it renders without relying on an external image host.
- Kept the existing signup and login flows functional, added an accessible password visibility toggle, and made “Remember me” control whether the login cookie persists after closing the browser.
- The “Forgot password?” affordance is present, but password recovery is not implemented yet.
- **Status:** UI implemented to match the supplied screenshot; included in the completed account and onboarding review.

### Wedding workspace onboarding and first overview

- Rebuilt the first-workspace setup page around the approved Stitch design, collecting a required workspace name plus optional wedding date and location.
- Persisted the optional date and location on the wedding workspace, and added an owner-only way to edit these details later.
- Replaced the dashboard placeholder with a first-time overview showing saved details and honest empty states for events, tasks, and guests.
- Added an active workspace navigation and dashboard shell. Links to planning areas lead to their existing scaffold pages; event, task, and guest creation are not implemented by this milestone.
- Avoided fabricated counts, progress percentages, ratings, or other workspace data.
- **Status:** Onboarding and overview UI implemented. Event/task/guest flows and additional dashboard sections still require implementation.
- **Verification:** Typecheck and lint pass. No test suite was run.

### Member invitations

- Added a responsive Members screen listing current workspace members and pending or expired invitations, with role badges and revoke actions for admins.
- Added Admin and Manager invitations, seven-day expiring single-use links, SHA-256 token storage, Resend email delivery, and transactional acceptance after the invitee signs in or creates an account with the invited email.
- Preserved the invitation token when switching between sign-in and sign-up so authentication returns invitees to the acceptance page instead of the new-workspace form.
- Added an admin-only member removal action and endpoint. The workspace owner and the acting admin cannot be removed through this action.
- Added Admin/Manager role editing for other non-owner members. Owners and Admins can change another member’s role; the workspace Owner and acting Admin’s own role are protected.
- Added clear expired, revoked, accepted, email mismatch, already-member, and existing-workspace states. Workspace Owners and Admins can send or revoke invitations; Managers can view the member list.
- Email sending requires `RESEND_API_KEY` and a verified `RESEND_FROM_EMAIL` in the environment used by the running server.
- **Status:** UI and API implementation complete; end-to-end email and acceptance flow requires Resend configuration and live verification.
- **Verification:** Typecheck and lint pass. No end-to-end test was run.

## In progress

- No major feature currently recorded as in progress.

## Planned

- Implement the approved product features described in the architecture and database design documents. Update this status file when each major feature is built or its status materially changes.
