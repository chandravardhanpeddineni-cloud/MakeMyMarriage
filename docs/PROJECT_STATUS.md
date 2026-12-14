# Project Status

Last updated: 2026-12-14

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
- Dashboard figures and sample guest, expense, member, event, and theme content on the marketing homepage are illustrative UI examples, not live wedding data or verified claims. Several product preview areas link to features whose full workflows are still in progress or not implemented.
- **Status:** Marketing homepage UI updated; the sample product previews are not backend-integrated.

### Stitch-aligned dashboard previews

- Reworked the overview screen and the static Events, Tasks, Guests, Invitations, Vendors, Expenses, Wedding Website, Gallery, and Livestream routes to resemble their corresponding Stitch dashboard screens.
- Added clearly labeled illustrative dashboard content to these unfinished views so the workspace looks populated during UI development. Sample actions and searches are presentation-only and do not save, filter, or export data.
- Kept actual wedding name, wedding date, location, member/invitation management, and settings connected to the existing data-backed flows. The overview countdown uses the saved wedding date.
- **Status:** Dashboard preview UI complete. The Events, Tasks, Guests, Vendors, Expenses, Livestream, and Wedding Website routes were subsequently replaced with their saved data features below. Remaining sample rows and metrics are illustrative and not persisted.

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
- Connected the overview task count and task preview to persisted tasks. Guest and expense sample summaries were subsequently connected to persisted records in their respective feature milestones.
- Made the overview task status controls interactive: authorized workspace roles can complete/reopen any task, while Members can change status only on tasks assigned to them. Status updates use the same permission-checked endpoint as the Tasks page.
- **Status:** Feature implementation complete; requires validation in the running app with multiple workspace roles.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four pre-existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no task feature errors remain. No end-to-end database or multi-role run was performed.

### Vendors

- Replaced the static Vendors dashboard preview with a wedding-scoped directory backed by a vendor collection and authenticated APIs for listing, creating, editing, and deleting vendor records.
- Added search and category filtering, responsive vendor cards, details and delete dialogs, and manual vendor entry. Owners, Admins, and Managers can manage records; Members can view them.
- Added explicit Google Places discovery through the server-side Places API. Results are transient and attributed; the app stores only a user-provided vendor record and optional Google Place ID. A partial unique index prevents duplicate saved Place IDs within one wedding.
- Normalized blank Place IDs to absent values during create/update so multiple manually added vendors do not collide on the unique Google Place ID index; clearing a Place ID removes it from the index.
- **Limitations:** Google discovery requires `GOOGLE_PLACES_API_KEY` in each server environment; the local key has been configured and verified. Production must be configured separately. Vendor contracts, bookings, payments, and reviews are not included.
- **Status:** Feature implementation complete; local Google Places search verified.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. Lint reports four existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. A Google Places connection request succeeded; no database-backed end-to-end vendor CRUD check was run.

### Wedding Expenses

- Replaced the sample Expenses page with wedding-scoped records and authenticated APIs to list, create, edit, and delete expenses. Records include title, total amount, currency, category, optional same-wedding vendor, date, notes, payment status, and amount paid so far.
- Owners, Admins, and Managers can create and manage expenses; Members can view them. Vendor references are checked against the active wedding. Inputs validate currency precision and keep amount paid consistent with Unpaid, Partially paid, or Paid status.
- Added search plus category, vendor, and payment-status filters; responsive desktop table and mobile cards; empty/no-match states; detail, add/edit, and delete dialogs. Partially paid records require an explicit amount paid.
- Paid and outstanding totals are derived from saved amounts and grouped by currency to avoid combining unlike currencies. The overview now uses the saved expense count and total and includes a recent-expense widget with totals and a useful zero state.
- **Limitations:** `amountPaid` stores the current cumulative paid amount; it is not a payment transaction ledger. Budgets, split payments, installments, receipts, and payment history are not included. The expense form currently offers INR, USD, GBP, EUR, AED, CAD, AUD, SGD, NZD, and JPY.
- **Status:** Feature implementation complete; needs owner validation in the running app with multiple workspace roles.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. Lint reports four pre-existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no expense feature errors remain. No end-to-end database or multi-role run was performed.

### YouTube Livestream

- Replaced the sample Livestream dashboard with wedding-scoped settings for a title, validated YouTube watch/live URL, optional wedding event, and public website visibility. Only the parsed YouTube video ID is stored.
- Owners, Admins, and Managers can save settings. Members see a read-only view. Event references must belong to the current wedding; new links require an active event, while an already-linked event can remain selected if archived.
- Added a responsive dashboard preview, editing form, visibility state, and a public link. Livestream configuration now appears as an optional section on the published `/w/[slug]` wedding website and embeds the stream only when visibility is enabled.
- Website slugs are generated from the wedding name plus a stable wedding-ID suffix when livestream settings are first saved. YouTube handles playback and its own private, deleted, or non-embeddable video states; the page includes a direct YouTube fallback link.
- **Limitations:** Stream scheduling or status detection, chat, analytics, other providers, and native streaming are not included. The stream's actual live/available state is controlled by YouTube.
- **Status:** Implementation complete; needs owner verification with a real embeddable YouTube livestream and multiple workspace roles.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. Lint reports four pre-existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`; no livestream feature errors remain. No live YouTube embed or end-to-end database/multi-role run was performed.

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

### Wedding Gallery

- Replaced the Gallery sample preview with a wedding-scoped album and photo workspace. Owners, Admins, and Managers can create/edit/delete albums, associate an active wedding event, upload JPG/PNG/WebP images, edit captions, choose album covers, and delete photos. Members can browse and download individual photos.
- Added direct signed uploads to Cloudinary's `authenticated` image delivery using server-only credentials. The server validates uploaded Cloudinary resources before saving metadata; images are limited to 10 MB and metadata stays in MongoDB rather than storing image binaries.
- `npm run cloudinary:check` has succeeded against the locally configured Cloudinary account. The same three server-only variables must also be configured in Vercel for production uploads and delivery.
- Added one revocable, unlisted guest gallery link per wedding. Guests do not sign in and can see only albums explicitly marked as shared. Public gallery pages do not expose workspace management data and are excluded from search indexing.
- Added a click-to-open photo viewer for workspace members and guests. It navigates only within the currently open album using previous/next buttons, keyboard arrows, Escape, and mobile swipe gestures. Guest viewers receive only the photos in albums already shared with them, and retain their existing download access.
- Added responsive empty states, album cards, photo grids, upload progress, caption editing, cover selection, link controls, and delete confirmations, following the saved Stitch gallery reference and approved V1 scope.
- **Limitations:** Guest uploads, comments, bulk sharing, album ZIP downloads, and photo editing are excluded. Guests can download individual photos only from albums marked as shared while the gallery link is enabled. Authenticated Cloudinary delivery URLs are signed, but previously copied image URLs are not individually time-limited; disabling the guest link blocks the public gallery page and future image URLs. Uploads are limited to 10 MB by the app and Cloudinary Free plan; verify the provider limit if the account plan changes. Production needs the three Cloudinary variables configured in Vercel.
- **Status:** Feature implementation complete; requires owner verification with the configured Cloudinary account and more than one workspace role.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. ESLint reports four existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. No end-to-end gallery checks were run in this increment.

### Wedding Website

- Added a responsive editor at `/dashboard/website` for Owners, Admins, and Managers. Members can view the page settings but cannot change them.
- Added three predefined themes, an editable welcome message, selection of active wedding events, and explicit selection of one existing gallery photo as the hero. Horizontal and vertical framing controls update the live preview and save the crop position for the public page. The editor includes responsive preview mode, save/publish controls, unpublish confirmation, and copy-link action.
- Replaced the livestream-only `/w/[slug]` placeholder with the public wedding website. It shows saved couple/date/location details, welcome message, selected active event details, the selected hero photo, the optional livestream when enabled, and a shared gallery link only when gallery sharing is enabled.
- Public website pages render from current saved data, and website saves, publishing, or unpublishing invalidate the matching public page so a subsequent visit reflects changes.
- Added persistent horizontal and vertical hero-photo framing values. Managers can adjust the crop with live sliders; the editor and public website use the saved position, defaulting to top-center to better protect faces.
- Unpublished or invalid slugs show a generic page without revealing wedding details. The public page does not show the full private gallery; gallery visibility follows the separate shared-album setting. Deleted gallery photos are cleared from the website's hero selection.
- **Limitations:** Themes are fixed presets; arbitrary page sections, custom domains/slugs, and a generic RSVP form are not included. Guests continue to respond through their guest-specific RSVP links. A hero image must already exist in the wedding's gallery.
- **Status:** Feature implementation complete; ready for owner review in the running app.
- **Verification:** `npm run typecheck`, `npm run lint`, and `git diff --check` pass. Lint reports four existing warnings in `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`. No end-to-end database, public privacy, or multi-role run was performed.

## Planned

- **Guest account/dashboard flow — product decision pending:** A scratch note proposed letting guests follow an invitation link, sign in, and land on a Guest Dashboard, without being prompted to create a wedding workspace. This differs from the current no-account public RSVP link at `/rsvp/[token]`; decide whether guests should have accounts and what they can access before planning implementation.
- Implement the approved product features described in the architecture and database design documents. Update this status file when each major feature is built or its status materially changes.
