# Interview preparation

1. **What problem does this app solve?** It keeps a report, investigation, resolution and timeline together so an operator can reconstruct an outage.
2. **Why a monorepo?** npm workspaces coordinate client and API commands and lock dependencies together while keeping separate entry points.
3. **What does Vite do?** It serves the React app during development and creates static production assets.
4. **How does routing work?** BrowserRouter maps URLs to pages. Layout renders child routes through Outlet when a user exists.
5. **Why Context?** Session shares the user, logout cleanup and notifications without passing them through every page.
6. **Where do filters live?** URL search parameters preserve them across navigation and refresh.
7. **How do you avoid stale responses?** Load invalidates its effect on cleanup and checks a request key before displaying results.
8. **Why use an Axios interceptor?** It attaches the bearer token, unwraps data and handles unauthorized responses consistently.
9. **How are chart values calculated?** Recharts receives the backend severity counts. A neutral ring represents an empty account.
10. **What does Node handle asynchronously?** HTTP and database I/O yield while awaiting results. bcrypt uses asynchronous hashing and comparison.
11. **Why separate app and server?** Supertest can exercise Express without executing the production database startup code.
12. **What is middleware?** A function in the request chain that can respond, pass control onward or raise an error.
13. **Why does middleware order matter?** Ownership lookup depends on authentication populating the request user first.
14. **How are async failures handled?** Express 5 forwards rejected handler promises to the final error middleware.
15. **Why PATCH?** Only supplied editable fields are changed. A separate status endpoint enforces the lifecycle.
16. **Why return 404 for another user's record?** It reveals the same information as a missing record.
17. **How does bcrypt protect passwords?** Registration creates a salted hash and login compares the supplied password using bcrypt.
18. **Why limit password bytes?** bcrypt considers at most 72 input bytes. The schema rejects longer inputs to avoid silent truncation.
19. **What does the JWT contain?** User ID as subject, session version and timing claims. Signed payloads are readable.
20. **How can logout invalidate a signed token?** Incrementing the stored version causes prior tokens to fail the next user lookup.
21. **Does CORS enforce ownership?** No. CORS governs browser access to responses. The API queries by authenticated owner and ID.
22. **How is mass assignment prevented?** Strict Zod objects whitelist fields. The server supplies the owner and history.
23. **Why embed notes?** They belong to one incident and can be saved atomically with its timeline. Large arrays eventually require archival.
24. **Which indexes help?** Unique email and reference indexes prevent duplicates. Owner-first compound indexes support scoped queries.
25. **Why compute severity rank?** Alphabetical sorting would put severity names in the wrong operational order.
26. **What if two operators submit transitions concurrently?** Mongoose optimistic concurrency rejects a stale overlapping save. The client should reload after a conflict.
27. **Why require a resolution note?** A closed incident should explain the recovery action. The server rejects missing or blank text.
28. **What happens after reopening?** Current resolution fields clear, earlier evidence remains in history and the record leaves the average until resolved again.
29. **How does the dashboard calculate average time?** MongoDB subtracts creation time from resolution time. The service divides the sum by the resolved count.
30. **How is test isolation achieved?** MongoMemoryServer launches a temporary MongoDB instance and the suite disconnects and stops it afterwards.
31. **What does a browser test catch beyond Supertest?** It checks React navigation, forms, real HTTP integration, layout and accessible selectors.
32. **How would you add teams?** Introduce membership and roles, authorize each operation against the team and resolve timeline actors independently of the viewer.
