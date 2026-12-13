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

### Stitch-aligned dashboard previews

- Reworked the overview screen and the static Events, Tasks, Guests, Invitations, Vendors, Expenses, Wedding Website, Gallery, and Livestream routes to resemble their corresponding Stitch dashboard screens.
- Added clearly labeled illustrative dashboard content to these unfinished views so the workspace looks populated during UI development. Sample actions and searches are presentation-only and do not save, filter, or export data.
- Kept actual wedding name, wedding date, location, member/invitation management, and settings connected to the existing data-backed flows. The overview countdown uses the saved wedding date; its metric cards and activity lists are labeled as sample content.
- **Status:** Dashboard preview UI complete. The Events, Tasks, and Guests routes were subsequently replaced with their saved data features below. The remaining sample rows and metrics are not persisted or connected to feature APIs; digital invitation management, vendors, expenses, wedding website editing, gallery management, and livestream configuration still require their production data workflows.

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
- Replaced the dashboard placeholder with a first-time overview showing saved details and honest empty states for events, tasks, and guests at the time of onboarding implementation.
- Added an active workspace navigation and dashboard shell. Links to planning areas lead to their existing scaffold pages; event, task, and guest creation are not implemented by this milestone.
- Avoided fabricated counts, progress percentages, ratings, or other workspace data.
- **Status:** Onboarding and overview UI implemented. Wedding Events, Planning Tasks, and Guest Management are now implemented below; digital invitation and additional dashboard sections still require implementation.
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

### Wedding Events

- Implemented wedding-scoped event storage and APIs for listing, creating, editing, archiving, restoring, and permanently deleting archived ceremonies and custom celebrations. Each record includes its local calendar date, start/end time, IANA time zone, venue, address, description, and dress code.
- Restricted event mutations to workspace Owners, Admins, and Managers. Members can view the schedule but do not receive mutation controls. Event IDs are always resolved within the authenticated member's wedding.
- Replaced the static Events preview with responsive list and calendar modes, search, upcoming/past/archived filters, an edit form, archive confirmation, restore action, and empty states based on the Stitch designs.
- Added a live Events-page countdown for the next active celebration. It counts down to the next event's start, shows remaining time while an event is underway, then advances after its end; it is hidden when no active or future event remains.
- Added permanent deletion for archived events only, with a confirmation step; active events must be archived first. Event success messages automatically dismiss after four seconds, while errors remain until dismissed.
- Connected the overview's event count and upcoming-events panel to saved events. Other dashboard sample sections remain illustrative.
- **Limitations:** Times are stored as local date/time strings alongside each event's IANA time zone; a wedding-wide time zone setting is not yet available. Events that span midnight are not supported. Cover-image uploads are deferred.
- **Status:** Feature implementation complete, including the live event countdown; ready for owner verification in the running app.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four pre-existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no event feature errors remain.

### Planning Tasks

- Added a wedding-scoped task model and APIs for creating, listing, editing, changing status, and deleting tasks. Tasks support a title, description, optional member assignment, optional active wedding event, date-only due date, priority, status, and completion timestamp.
- Added task assignment and event ownership validation so IDs from other weddings cannot be linked. Owners, Admins, and Managers can manage all tasks; Members can view tasks and change among Pending, In Progress, and Completed for tasks assigned to them.
- Task overdue indicators use the signed-in member's browser-local calendar date, recalculated while the Tasks page remains open.
- Task edits retain an already linked same-wedding event if it has since been archived; new links still require an active event. The edit form labels that existing archived event.
- Replaced the static Tasks preview with a responsive task workspace: All Tasks, My Tasks, and Completed views; search and status, priority, member, and event filters; edit/delete confirmation; inline three-state status selectors; and empty/no-match states.
- Connected the overview task count and task preview to persisted tasks. Guest and expense sample summaries remain illustrative.
- Made the overview task status controls interactive: authorized workspace roles can complete/reopen any task, while Members can change status only on tasks assigned to them. Status updates use the same permission-checked endpoint as the Tasks page.
- **Status:** Feature implementation complete; requires validation in the running app with multiple workspace roles.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four pre-existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no task feature errors remain. No end-to-end database or multi-role run was performed.

### Guest Management

- Added wedding-scoped guest records for an individual or family group, with optional email/phone, maximum party size, event associations, notes, and RSVP status defaulting to Pending.
- Guest API validation now allows email, phone, event IDs, and notes to be omitted; maximum party size defaults to one and RSVP status defaults to Pending.
- Added create, list, edit, and permanent delete APIs. Mutations are restricted to Owners, Admins, and Managers; event associations must belong to the current wedding. Emails are normalized but intentionally not unique.
- Replaced the static Guests page with a responsive directory, search, event and RSVP filters, empty/no-match states, read-only Member view, guest details, add/edit form, and delete confirmation.
- Connected the dashboard guest record count, maximum party size, and RSVP status summary to saved data. Public RSVP counts now include the confirmed attending headcount.
- **Status:** Feature implementation complete; requires validation in the running app with multiple workspace roles.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no guest feature errors remain. No end-to-end database or multi-role run was performed.

### Guest Invitation Sharing + Public RSVP

- Added invitation-link copying for Owners, Admins, and Managers. A deterministic HMAC-signed guest token produces the same link for a guest; the link is not stored in the database.
- Added a responsive, no-login public invitation at `/rsvp/[token]` that shows the couple's details and only the active events assigned to that guest. Contact information, private notes, and other guests are excluded. This route is distinct from `/invite/[token]`, which is reserved for member workspace invitations.
- Guests can accept or decline, set an accepted headcount within the current party-size limit, add an optional note, and update their response using the same link. RSVP writes update the guest record atomically; deleted guests and inactive weddings resolve to a generic unavailable state.
- Guest list, guest details, and dashboard RSVP summaries display the saved status and accepted party size.
- Replaced the Invitations & RSVP sample dashboard with wedding-scoped guest records, live RSVP counts, search/status filters, and a copy-link action. Workspace member invitations remain managed on the separate Members page; guest email delivery is not implemented.
- **Limitations:** Links have no independent expiry or revoke control; deleting the guest or rotating `JWT_SECRET` invalidates them. Invitation email delivery, bulk sharing, reminders, and response history are outside this increment.
- **Status:** Implementation complete; verify invitation copying, public submission, repeat updates, and workspace role behavior in the running app.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. No live database or multi-user concurrency run has been performed.

## In progress

- No major feature currently recorded as in progress.


## Planned

- Implement the approved product features described in the architecture and database design documents. Update this status file when each major feature is built or its status materially changes.
