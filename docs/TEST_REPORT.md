# Verification report

Executed on Windows with Node 24.13.0, npm 11.19.1 and disposable MongoDB 7.0.24. No Atlas or deployed systems were used.

## API

On 22 December 2026 Codex ran npm.cmd test with Vitest 4.1.12 and Supertest. Two suites passed, 19 tests passed, zero failures, 7.87 seconds.

| Case | Verified result |
|---|---|
| Registration | 201 with token and no password hash |
| Duplicate email | 409 |
| Login and logout | Profile accessible before revocation and 401 afterwards |
| Wrong password | 401 |
| Missing authentication | 401 |
| Creation | Open status and INC reference |
| Bad severity and owner injection | Both rejected with 400 |
| List | Reference, literal bracket search and combined filters work |
| Invalid ID or page | 400 |
| Update and note | Both persisted on subsequent GET |
| Skipped investigation | 409 |
| Missing resolution | 400 and no extra history entry |
| Resolve and reopen | Resolution timestamp clears and old note and actor remain |
| Other account | Empty list and 404 for read, update and delete |
| Deletion | Subsequent GET returns 404 |
| Metrics | Owner count, severity, status and exact resolution duration match |
| Concurrent saves | Stale document raises VersionError |
| Unchanged edit | PATCH and subsequent GET preserve history. The stored updatedAt timestamp stays unchanged. |
| MongoDB restart | Reauthenticated and recovered In Progress status and both history events after stopping and restarting WiredTiger using the same files |

## Build and browser

npm run build passed with Vite 7.3.8. Final JavaScript bundles measured 331.36 kB and 346.36 kB before compression. npm run smoke passed in installed headless Chrome using the production client, local Express and isolated MongoDB. It covered registration, creation, editing, notes, investigation, resolution, reopening, dashboard, mobile width at 390 pixels, search, cancel and confirm deletion, profile, logout, login, seeded data, page two, critical filtering and clearing filters. The screenshot in this directory comes from that workflow.

## Findings and fixes

- CodeZero's [initial attempt](CODE0_USAGE.md) executed zero suite tests because Windows blocked temporary directory creation. In a separate session, Codex reproduced an extra “Details updated” event with the new regression test. Checking isModified() before recording history fixed the failure.

- Port 4000 was occupied during the final check. The browser test now accepts optional port and build directory overrides. Express rejected the first isolated build under a hidden cache directory. Rebuilding under a non-hidden directory and running on ports 14000 and 15173 passed. The default production build also passed separately.

- The first immediate restart check recovered an Open incident after the API acknowledged In Progress. The persistent connection now requests journal acknowledgement. The new restart regression passed using that connection configuration.
- The December 22 production build and Chrome smoke run passed. Chrome captured the [dashboard](dashboard.png), [list](incidents.png) and [resolution](resolution.png) from local test accounts.

- Sandbox permissions initially blocked npm downloads, MongoDB cache creation and loopback access. The first suite setup skipped all 17 cases. Authorized local execution allowed the full suite to run.
- The initial build warned about a 679 kB JavaScript bundle. Splitting chart dependencies cleared the warning.
- Edge and Chrome initially timed out during navigation. Chrome succeeded with localhost bindings, proxy bypass, GPU disabled and navigation waiting for commit. A temporary relay was removed before final verification.
- A title selector missed the accompanying incident reference. The smoke script now selects the link by accessible name.
- Manual dashboard screenshot review exposed a lingering logout toast. Successful authentication now clears that message.

## Limits

Browser interactions were automated. Visual review covered the dashboard. No hands-on device session, successful Edge run, persistent seed command against Atlas, external deployment, load testing or security audit was performed. Before a demo, verify keyboard navigation, a direct detail-page reload and responsive tables on the intended device.
