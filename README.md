<div align="center">
  <img src="frontend/public/logo.svg" width="54" alt="">
  <h1>CloudOps · Incident Management System</h1>
  <p>Report an outage, assign an engineer and follow recovery in one shared workspace.</p>
  <p><strong>MongoDB &nbsp;·&nbsp; Express.js &nbsp;·&nbsp; React &nbsp;·&nbsp; Node.js</strong></p>
  <p><a href="#quick-start">Quick start</a> &nbsp;·&nbsp; <a href="#demo-accounts">Demo accounts</a> &nbsp;·&nbsp; <a href="#architecture">Architecture</a> &nbsp;·&nbsp; <a href="#testing">Testing</a> &nbsp;·&nbsp; <a href="#code0-development-notes">Code0</a></p>
</div>

[![Animated CloudOps walkthrough showing the operations dashboard, incident assignment, resolution and mobile layout. Click to watch the full video.](docs/media/cloudops.gif)](https://drive.google.com/file/d/1d96K0_gqZXj9zmTwj1q_AMPTIBIkIII0/view?usp=sharing)

**[▶ Watch the full walkthrough on Google Drive · 3 min 13 sec](https://drive.google.com/file/d/1d96K0_gqZXj9zmTwj1q_AMPTIBIkIII0/view?usp=sharing)**

## A payment outage from three perspectives

When checkout requests start returning HTTP 503 errors, the team needs to know who owns the incident, what has been tried and whether payments are working again. CloudOps keeps the service, owner, discussion and recovery notes on the same incident record.

| Role | What happens in the demo |
| --- | --- |
| **Admin** | Reports the payment outage against API Gateway, sets severity to High and assigns Neil Park. |
| **Engineer** | Opens the assignment in **My incidents**, documents a connection pool issue, records the fix and closes the incident. |
| **Viewer** | Browses the Kanban board and checks the closed incident’s timeline and resolution with read-only access. |

**Incident lifecycle**

```mermaid
flowchart LR
  A[Open] --> B[Acknowledged] --> C[Investigating] --> D[In Progress] --> E[Resolved] --> F[Closed]
```

## Workspace features

- **Triage** — Search by title or incident ID, filter by severity, status, service or assignee, and switch between list and Kanban views.
- **Response** — Assign owners, add comments and tags, record the root cause and resolution, and review the event timeline.
- **Operations** — Track manually reported service health, incident volume, severity distribution, resolution rate and mean time to resolution.
- **Team coordination** — Manage roles, review activity logs and check assignment notifications.
- **Everyday tools** — Use Ctrl+K for global search, export CSV reports and switch themes on desktop, tablet or mobile.

| Operations dashboard | Kanban board |
| --- | --- |
| [![Operations dashboard](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png) | [![Kanban board](docs/screenshots/kanban.png)](docs/screenshots/kanban.png) |
| **Incident details** | **Analytics** |
| [![Incident timeline and ownership](docs/screenshots/detail.png)](docs/screenshots/detail.png) | [![Incident analytics](docs/screenshots/analytics.png)](docs/screenshots/analytics.png) |

## Quick start

Install Node.js 22.12+ or 24 LTS with npm and MongoDB Community Server 7 or 8. Start MongoDB, then open PowerShell in the cloned repository root.

```powershell
Copy-Item .env.example .env
npm ci
npm run seed
npm run dev
```

Open [CloudOps](http://localhost:5173) and select **Sign in**. Check [API health](http://localhost:5000/health) if the dashboard cannot load.

**First run only** — Seed an empty development database. This creates five accounts, six services and thirty sample incidents. Skip the seed step if you already have data. Keep your existing `.env` when restarting the project.

<details>
<summary>Environment variables and MongoDB Atlas</summary>

The backend reads the root `.env`. Keep it out of version control.

| Variable | Local setting |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/cloudops` |
| `CLIENT_URL` | `http://localhost:5173` |
| `PORT` | `5000` |
| `JWT_SECRET` | A private signing key. A blank value generates a temporary development key, so restarting the server ends active sessions. |

For Atlas, allow your IP and set `MONGO_URI` to a private connection string that includes the database name. Never put secrets in frontend variables.

</details>

## Demo accounts

Use the shared password `OrbitDemo42!` **only with the disposable local seed data**. Keep these accounts off public servers.

| Role | Email | Access |
| --- | --- | --- |
| Admin | `admin@cloudops.test` | Manage incidents, assignments, services and team access |
| Engineer | `engineer@cloudops.test` | Report incidents, claim unassigned work and resolve assigned incidents |
| Viewer | `viewer@cloudops.test` | Browse incidents, service health and analytics |

## Architecture

```mermaid
flowchart TD
  UI[React and Vite] --> Client[TanStack Query and Axios]
  Client --> API[Express REST API]
  API --> Auth[Session and role checks]
  Auth --> Rules[Validation and incident rules]
  Rules --> Models[Mongoose models]
  Models --> DB[(MongoDB)]
```

| Location | Responsibility |
| --- | --- |
| `frontend/src/` | React views, routing, forms, charts, themes and responsive navigation |
| `backend/src/auth.js` | Authentication, password checks and JWT sessions in HTTP-only cookies |
| `backend/src/incidents.js` | Incident assignment, status transitions, comments and history |
| `backend/src/operations.js` | Operational reporting and workspace endpoints |
| `backend/src/models.js` | MongoDB schemas, relationships and indexes |

The local API base URL is `http://localhost:5000/api/v1`. See the [API reference](docs/API-DOCUMENTATION.md), [Postman collection](docs/CloudOps.postman_collection.json), [request flow](docs/ARCHITECTURE.md) and [database design](docs/DATABASE-DESIGN.md).

## Testing

Run the following checks from the repository root.

```powershell
npm run lint
npm test
npm run build
```

The backend uses the Node.js test runner, Supertest and an isolated MongoDB test instance. The frontend uses Vitest and React Testing Library. The first backend test run may download a MongoDB binary.

### Browser verification

With the app running against a disposable seeded database, run the Playwright walkthrough in a second terminal if the demo spec is installed.

```powershell
npx playwright install chromium
npx playwright test e2e/demo.spec.js --workers=1
```

For a manual check, create a uniquely named incident as Admin. Sign in as the assigned Engineer and progress it through closure. Reload it as Viewer and confirm the saved resolution is visible and the incident editing controls are absent. See the [testing guide](docs/TESTING-GUIDE.md) for additional cases.

## Code0 development notes

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during the review of CloudOps. ChatGPT also assisted with the initial implementation and demo preparation.

<!-- Before publishing, keep 3–5 activities you actually completed. Replace each bracketed field with your own evidence. A review can end with no change. -->
| Activity | What Code0 suggested | My independent check | Outcome |
| --- | --- | --- | --- |
| Trace incident creation through React, Express and MongoDB | [Specific finding] | [Files or request checked] | [Result] |
| Review Admin, Engineer and Viewer permissions | [Specific finding] | [Role and operation checked] | [Result] |
| Check incident validation and status transitions | [Specific finding] | [Input and API response] | [Result] |
| Review responsive layouts | [Specific finding] | [Screen size and behavior observed] | [Result] |
| Review Playwright incident lookup | [Specific finding] | [Test run or locator checked] | [Result] |

<details open>
<summary><strong>Selected Code0 sessions</strong></summary>

| Architecture review | Testing and debugging |
| --- | --- |
| [![Code0 architecture review](docs/code0/01-architecture.png)](docs/code0/01-architecture.png) | [![Code0 testing review](docs/code0/05-testing.png)](docs/code0/05-testing.png) |

</details>

## Known limitations

- Service health is updated manually. CloudOps does not poll production infrastructure or page an on-call engineer.
- Notifications refresh periodically, so a new assignment can take up to 30 seconds to appear.
- The incident workflow moves forward only. Closed incidents cannot be reopened.
- Incident saves and related history updates are separate writes. A failure during a later write can leave incomplete history.

See [scope and limitations](docs/KNOWN-LIMITATIONS.md) for deployment and scaling considerations.

---

**Sanket Mohan Kotkar** · Software Developer Intern assessment · Frigga Cloud Labs
