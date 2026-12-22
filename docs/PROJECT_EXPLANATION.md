# Understanding IncidentOps

Imagine checkout stops working. A developer needs to record what broke, what they tried and how service recovered. An incident collects these facts in one place. Each account sees only its own reports.

## From browser to database

React Router selects the page from the URL. App owns the current user and notification. Layout checks for a user before rendering its child route. A user can bypass a browser screen, so the API independently authenticates requests and checks ownership.

Registration validates name, email and password with Zod. The server lowercases the email, hashes the password with bcrypt at cost 12 and stores the hash. Login compares the supplied password against that hash. A successful login or registration gives the browser a public profile and an eight-hour JWT containing the user ID and account version. Axios reads the token from tab session storage and sends it as a bearer header. Refreshing the page calls /auth/me to restore the profile.

The API checks the signature, expiry and stored account version. Logout increments the version so previous tokens fail on their next request. This needs a user lookup on each request and signs out every device. If the network fails during logout, only local removal is guaranteed. JavaScript can read session storage, so avoid injecting untrusted HTML.

## Follow one resolution

1. In Details, a user investigating an In Progress incident submits a resolution note. ActionForm disables its button during the request.
2. Axios sends a PATCH with status and resolution to the incident status endpoint.
3. Express applies headers, CORS and a JSON size limit. Authentication finds the user. The router parameter handler validates the ID and looks up both ID and owner.
4. Zod checks the request shape. changeStatus checks that the next state follows Open → In Progress → Resolved → Open and requires a trimmed resolution for Resolved.
5. The service sets the resolution time and records the actor, old status, new status, time and note. Mongoose saves all changes to one document. If another save changed its version after the read, the API returns a conflict.
6. React navigates to the detail URL with a new location key. Load requests fresh data and ignores responses from obsolete requests. The timeline displays the newest event first.

Reopening clears the current timestamp and resolution. The previous resolution stays on the timeline. If resolved again, elapsed time starts at the original creation date. An investigation note has its own embedded text entry plus a timeline event.

## Data and reporting

A User can own many Incidents. The owner ID identifies the creator because ownership never changes. The same user is the only possible actor, so the UI uses the signed-in name for timeline entries. Embedded arrays simplify one-record reads and atomic updates but grow over time.

List requests match owner first, apply optional filters, compute a numeric severity rank and return ten rows. A separate count tells the UI when to disable Next. Dashboard aggregation groups by severity and status, sums elapsed milliseconds and divides by the number resolved. With none resolved the average is null. Recent incidents come from a separate sorted query. Simultaneous writes can briefly make separate reads disagree.

## Handling mistakes

Strict body schemas reject protected fields such as owner. Search escapes regular expression characters. The unique email index handles concurrent registrations. Central error middleware translates known failures to JSON and hides unexpected exception details. The UI presents validation messages, loading states, empty lists and retry controls. Version checks protect overlapping server saves. An old edit form submitted later can still replace newer field values because the form carries no version.

## How to check the design

Run the API tests, then trace a single Supertest request through app, middleware, route handler, service and model. The suite starts a separate MongoDB process. The Chrome check uses another temporary database and the actual built React client. See TEST_REPORT.md for scope.
