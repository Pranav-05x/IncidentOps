# Code0 development activities

On December 22, 2026, I used the Code-Zero agent in the CodeZero VS Code extension with Codex selected as the AI provider. The six screenshots below record those sessions. A separate Codex session implemented and tested the change described in activity 3.

## 1. Authentication workflow analysis

I asked CodeZero to trace authentication through the existing source without changing it. It followed the React forms and Axios requests into Express, explained Zod validation and bcrypt password hashing, then traced JWT verification, MongoDB session version checks and incident ownership enforcement.

The analysis explained why a signed-in user can only retrieve their own records. It also identified three limitations. A script injected through XSS could read a token in `sessionStorage`, and the application lacks email verification and password recovery. This was a source review. CodeZero changed no files.

[Authentication request](code0-screenshots/01-auth-request.png) · [React forms and server files](code0-screenshots/01-auth-react-forms.png)

## 2. Incident management code review

CodeZero reviewed the incident routes, models, validation, UI and tests. It identified five issues.

| Finding | Evidence and outcome |
|---|---|
| A stale edit form can overwrite newer values | Found by tracing the code. Still open. |
| Deletion ignores intervening changes | Found by tracing the code. Still open. |
| Saving identical details creates a misleading history entry | Confirmed in an isolated Node.js check. Selected for the fix below. |
| Pagination accepts unexpected numeric formats | CodeZero confirmed coercion in an isolated Node.js check. Still open. |
| The search input allows more characters than the API accepts | Found during review. Still open. |

CodeZero changed no files and did not run the database-backed suite or reproduce the concurrency findings in a browser during this review.

[Five findings](code0-screenshots/02-review-findings.png) · [Checks and recommendations](code0-screenshots/02-review-verification.png)

## 3. Preventing misleading history entries

I asked CodeZero to address the unchanged-edit finding and propose a regression test. It recommended checking Mongoose's `item.isModified()` after assigning validated fields and before appending history. Appending history first would itself mark the document as modified.

**CodeZero verification.** In isolated checks, identical values and whitespace-only differences after trimming returned `false`. A genuine title change returned `true`. Windows sandbox permissions blocked file changes and temporary directory creation during Vitest initialization. CodeZero modified zero files and executed **zero suite tests** in that attempt.

[Fix and test request](code0-screenshots/03-fix-request.png) · [Change detection and blocked test run](code0-screenshots/03-change-detection.png)

**Separate Codex implementation and verification.** Codex added a [regression test](../server/tests/api.test.js) and ran it against the original handler. It failed because a subsequent GET returned an extra “Details updated” event. Codex then added the early return in the [incident handler](../server/src/incidents.js). The passing test checks the PATCH response, persisted history and unchanged `updatedAt` timestamp.

Codex reran `npm.cmd test` with two suites and 19 passing tests, including the new regression. `npm.cmd run build` also passed. The [verification report](TEST_REPORT.md) records the results. These are automated checks run by Codex.
