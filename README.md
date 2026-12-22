# IncidentOps — Incident Management System

A MERN workspace for reporting outages, investigating failures and tracking recovery. When alerts and fixes live in separate chats, developers lose the sequence of events. IncidentOps gives each operator a private, searchable incident register with an activity timeline and live database summaries on page load.

![Dashboard captured from the seeded local application](docs/dashboard.png)

[Browse incidents](docs/incidents.png) · [Resolved incident with timeline](docs/resolution.png) · [Verification report](docs/TEST_REPORT.md)

## Features and functionality

- Register and sign in to a private incident workspace. Sign out to revoke existing sessions.
- Report an outage with its affected service, severity and description. Edit the report or confirm permanent deletion.
- Investigate an incident, record findings, resolve with a required note and reopen while retaining the timeline.
- Search by reference or title, combine filters, sort by date or severity and page through results.
- Review status counts, severity distribution, critical incidents, average resolution time and recent reports on the dashboard.

## Technologies used

| Layer | Tools |
|---|---|
| Web client | JavaScript, React, Vite, React Router, Axios, Tailwind CSS, Recharts, Lucide |
| API | Node.js, Express, Zod, bcrypt, JWT, Helmet, CORS, express-rate-limit |
| Data | MongoDB and Mongoose |
| Verification | Vitest, Supertest, MongoDB Memory Server and Playwright with Chrome |

## Try it locally

Use Node.js 24 and npm 11. Run commands from the repository root. On Windows use npm.cmd if PowerShell blocks npm.ps1.

```sh
npm ci
npm run demo
```

Open http://localhost:5173 and sign in with demo@example.org and the temporary password printed by the demo server. The first run downloads a MongoDB binary. Wait for the credentials before signing in. The database holds 12 sample incidents and disappears on shutdown. Stop with Ctrl+C.

Try reporting a critical Gateway outage. Open the record, edit its description, start investigation, add a finding and resolve with a rollback note. Check the dashboard, reopen the incident and inspect its history. Search by reference, filter by service and try deleting a record.

## Persistent development

For Windows PowerShell, run these commands once from the project root with MongoDB Community running on port 27017. The setup leaves existing configuration files intact.

```powershell
if (!(Test-Path server/.env)) {
  $key = node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
  (Get-Content server/.env.example).Replace('JWT_SECRET=', "JWT_SECRET=$key") | Set-Content -Encoding ascii server/.env
}
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
npm.cmd run dev
```

Open http://localhost:5173 and register. Check http://localhost:4000/api/health if the UI cannot connect. To verify persistence, create an incident, start investigation, restart the servers and sign in again. The reference and status should match. Persistent mode waits for MongoDB journal acknowledgement before confirming writes.

### Manual setup or Atlas

1. Start local MongoDB or create a dedicated Atlas database. Copy server/.env.example to server/.env and client/.env.example to client/.env. For Atlas, create a database user with read/write access to incidentops, allow your current IP and copy the driver connection string into MONGODB_URI in server/.env. Include /incidentops before the query string and URL-encode special characters in the password. Never paste this URI into client files or screenshots.
2. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Save it only in the server environment.
3. Run `npm run dev` for both processes or run `npm run dev -w server` and `npm run dev -w client` separately. Register in the browser.
4. Optionally supply fresh SEED_EMAIL and SEED_PASSWORD values and run `npm run seed` once against a development database. This creates a separate account. Remove seed credentials afterwards.

| Variable | Location and purpose |
|---|---|
| MONGODB_URI | Server, required connection URI including database name |
| JWT_SECRET | Server, required random signing key of at least 32 characters |
| PORT | Server, defaults to 4000 |
| CLIENT_ORIGIN | Server, exact browser origin without a trailing slash, defaults to http://localhost:5173 |
| NODE_ENV | Server, development locally and production on Render |
| TRUST_PROXY_HOPS | Server, default 0. Use 1 only behind a verified single trusted proxy with no direct ingress |
| SEED_EMAIL, SEED_PASSWORD | Optional development seed account only |
| VITE_API_URL | Client, public API base including /api, defaults to http://localhost:4000/api |

## Architecture

```mermaid
flowchart LR
  A[React Router and Tailwind UI] --> B[Axios]
  B -->|JSON and bearer JWT| C[Express middleware]
  C --> D[Zod and route handlers]
  D --> E[Lifecycle and reporting services]
  E --> F[Mongoose]
  D --> F
  F --> G[(MongoDB)]
```

Vite bundles React, Lucide icons and Recharts. Express handles authentication with bcrypt and signed JWTs. The server checks the token version and owner on requests. Each User has a unique email, password hash and session version. Many Incidents reference one User through owner. Each incident stores a unique reference, title, description, affected service, severity, status, timestamps, optional current resolution and embedded notes and history with actor IDs. Compound indexes cover owner with creation time and owner with status and severity. A version check guards concurrent document saves.

## REST API

Paths below include the API prefix. Send JSON. Successful responses contain a data property. Failures contain an error string. Except for registration, login and health, send `Authorization: Bearer <token>`. Creation returns 201, other successes 200. Validation errors return 400, authentication failures 401, missing or inaccessible incidents 404, conflicts 409, oversized bodies 413 and throttled requests 429.

| Method and path | Input or result |
|---|---|
| GET /api/health | Process liveness |
| POST /api/auth/register | name, email, password → user and token |
| POST /api/auth/login | email, password → user and token |
| GET /api/auth/me | Current public profile |
| POST /api/auth/logout | Revoke all tokens for account |
| GET /api/incidents | items, total and available services |
| POST /api/incidents | title, description, service and severity |
| GET /api/incidents/:id | Full owned record including notes and timeline |
| PATCH /api/incidents/:id | Any nonempty subset of the four creation fields |
| DELETE /api/incidents/:id | Permanently remove owned record |
| PATCH /api/incidents/:id/status | status and, when resolving, resolution |
| POST /api/incidents/:id/notes | text of investigation note |
| GET /api/dashboard/stats | total, status and severity counts, averageMs and five most recent records |

Use the MongoDB _id in paths. Optional list parameters are search (literal title or reference substring), service, severity (Low, Medium, High, Critical), status (Open, In Progress, Resolved), sort (Newest, Oldest, Severity highest first) and page (starts at 1, ten per page).

```json
{"title":"Payment timeouts","description":"Checkout requests exceed 30 seconds","service":"Billing","severity":"High"}
```

The only allowed cycle is Open → In Progress → Resolved → Open. Reopening clears the current resolution while retaining the historical note. Average time measures creation to latest resolution across currently resolved incidents. Critical counts include all statuses.

## Verification

On December 22, 2026, all 19 automated tests passed, including MongoDB restart and unchanged-edit regression tests. The production build and Chrome workflow also passed. See the [verification report](docs/TEST_REPORT.md).

Run `npm test` for the API and persistence tests. For browser verification, install Google Chrome, use the default local API URL and free ports 4000 and 5173. Run `npm run build` followed by `npm run smoke`. The browser test uses disposable data and regenerates all three screenshots.

## Deployment checklist

- Atlas — create a dedicated database user limited to the target database. Allow the backend's outbound addresses and store the connection URI on Render only.
- Render — create a Node web service from the repository root. Use Node 24, build with `npm ci`, start with `npm start` and use /api/health. Set MONGODB_URI, JWT_SECRET, NODE_ENV=production and CLIENT_ORIGIN to the exact HTTPS frontend origin. Use the assigned PORT. Check the proxy path before configuring TRUST_PROXY_HOPS for IP rate limiting.
- Vercel — select client as project root with access to the workspace lockfile, Vite build `npm run build` and output dist. Set VITE_API_URL to the HTTPS Render URL ending in /api before building. client/vercel.json supports SPA deep links.
- Verify health, registration, refresh on a detail URL, isolation between two accounts and logout. Keep secrets out of client variables. No hosting accounts are needed for local use.

## Boundaries and improvements

Records are private per user. Profile is read-only. Tokens in session storage remain exposed to scripts running in the origin. Logout revokes all sessions when the API is reachable. Rate limiting is per server process. Embedded history grows with use, and substring queries and large page offsets can become expensive. Consider a hardened cookie design with CSRF controls, per-device sessions, team roles, history archival and indexed search as requirements grow.

## AI development experience — Code0

I used the Code-Zero agent in VS Code with Codex as the AI provider for three tasks.

1. **Authentication analysis.** CodeZero [traced the sign-in workflow](docs/code0-screenshots/01-auth-react-forms.png) and identified token exposure risks, missing email verification and missing password recovery.
2. **Incident review.** CodeZero [identified five issues](docs/code0-screenshots/02-review-findings.png) and confirmed pagination coercion and misleading history entries with isolated Node.js checks.
3. **Bug fix and regression test design.** CodeZero proposed checking Mongoose change tracking before recording an edit. Its [isolated checks](docs/code0-screenshots/03-change-detection.png) distinguished unchanged values from real edits. Windows permissions blocked edits and suite execution in that session.

In a separate session, Codex reproduced the failure with a regression test, implemented the guard and verified the fix. The [activity log and six screenshots](docs/CODE0_USAGE.md) describe each contribution and the remaining findings.

## Further reading

See the [project explanation](docs/PROJECT_EXPLANATION.md), [file guide](docs/FILE_GUIDE.md) and [interview questions](docs/INTERVIEW_PREPARATION.md).
