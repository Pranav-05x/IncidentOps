# File guide

Paths are relative to the repository root.

| File | Purpose |
|---|---|
| package.json | Workspaces, coordinated dev and demo processes, build, seed and verification commands |
| package-lock.json | Exact dependency graph used by npm ci |
| .gitignore | Excludes environments, installed dependencies, logs and generated builds |
| client/package.json | React dependencies and Vite scripts |
| client/.env.example | Public API base configuration |
| client/index.html | Browser entry and root mount |
| client/vite.config.js | React and Tailwind plugins, chart bundle and development port |
| client/vercel.json | Deep link fallback to the SPA entry |
| client/src/main.jsx | App restores sessions and owns routes, Layout renders navigation, Auth handles sign-in and registration, Profile fetches account details |
| client/src/shared.jsx | Session context, Axios interceptors, Load request state, ActionForm submission state, Heading, Rows, Badge and date formatting |
| client/src/Overview.jsx | Dashboard renders counts, duration and chart. Incidents converts filter controls into URL parameters and pages |
| client/src/Incident.jsx | Editor shares create and edit fields. Details renders notes, lifecycle, history and delete confirmation. commit refreshes after success |
| client/src/style.css | Tailwind layers for typography, responsive sidebar, controls, badges and tables |
| server/package.json | API dependencies and Node, Vitest and seed scripts |
| server/.env.example | Server configuration names and local defaults |
| server/src/server.js | Validates configuration, connects to MongoDB, initializes indexes, listens and handles shutdown |
| server/src/database.js | Opens the persistent connection and waits for journal acknowledgement |
| server/tests/restart.test.js | Restarts MongoDB with the same data directory and checks login, incident status and history |
| server/src/app.js | createApp assembles HTTP middleware, routes, health and dashboard endpoints and error handling without starting a listener |
| server/src/models.js | User and Incident schema definitions, embedded arrays, timestamps, indexes and enums |
| server/src/validation.js | Zod schemas for credentials, registration, editable fields, transitions and filters |
| server/src/middleware.js | authenticate verifies sessions, owned loads scoped incidents, fail and errors produce safe responses |
| server/src/auth.js | Rate-limited registration and login, session creation, public profile and revocation |
| server/src/incidents.js | Router and HTTP handlers for list, CRUD, transitions and notes |
| server/src/services.js | changeStatus applies lifecycle rules, list builds search and pagination queries, stats aggregates metrics |
| server/src/demo.js | populateDemo creates the sample operator and twelve incidents through the same lifecycle rules |
| server/src/seed.js | Runs populateDemo against the configured development database |
| server/src/preview.js | Starts temporary MongoDB with generated credentials for npm run demo |
| server/tests/api.test.js | Vitest fixtures and Supertest checks including stale saves |
| smoke.mjs | Hosts client/dist and API locally, drives headless Chrome and captures docs/dashboard.png |
