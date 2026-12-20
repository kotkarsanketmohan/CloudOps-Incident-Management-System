# REST reference

Base URL `http://localhost:5000/api/v1`. Import [CloudOps.postman_collection.json](CloudOps.postman_collection.json) into Postman. Use Login first and leave its cookie jar enabled. Set the collection IDs from list results. Run individual requests deliberately against a disposable demo database. The collection includes deletes and access changes.

Send JSON and `X-CloudOps: 1` on every write. The browser also sends its Origin and the session cookie. Registration, login and health are public. Other routes require an active session. GET responses use 200. Creates use 201. CSV responses are attachments.

## Example session

```http
POST /api/v1/auth/login HTTP/1.1
Content-Type: application/json
X-CloudOps: 1

{"email":"admin@cloudops.test","password":"OrbitDemo42!"}
```

Successful JSON responses follow this structure. IDs below are illustrative.

```json
{"success":true,"message":"OK","data":{"_id":"000000000000000000000001","name":"Mira Rao","email":"admin@cloudops.test","role":"Admin","active":true}}
```

Example of a rejected transition

```json
{"success":false,"message":"Advance one stage at a time","errors":[]}
```

Status codes include 400 invalid request, 401 missing or expired session, 403 role or origin denied, 404 missing resource, 409 conflict, 413 oversized request, 429 rate limit, 500 unexpected error and 503 database unavailable.

## Routes

| Method | Path | Permission and response | Example JSON body |
|---|---|---|---|
| GET | `/health` | Public readiness | — |
| POST | `/auth/login` | Public, sets cookie | `{"email": "admin@cloudops.test", "password": "OrbitDemo42!"}` |
| POST | `/auth/register` | Public, creates Viewer | `{"name": "Demo", "email": "new@example.org", "password": "ExamplePass42!"}` |
| GET | `/auth/me` | Own session | — |
| PATCH | `/auth/profile` | Own profile | `{"name": "Demo user"}` |
| PATCH | `/auth/change-password` | Own password, renews cookie | `{"current": "OrbitDemo42!", "password": "NewExample42!"}` |
| POST | `/auth/logout` | Revoke all own sessions | — |
| GET | `/incidents` | Paginated items, total, page, limit | — |
| GET | `/incidents/export` | CSV with same filters | — |
| GET | `/incidents/{{incidentId}}` | Incident and references | — |
| GET | `/incidents/{{incidentId}}/timeline` | Newest events first | — |
| GET | `/incidents/{{incidentId}}/comments` | Discussion | — |
| GET | `/services` | Active inventory and incident counts | — |
| GET | `/services/{{serviceId}}` | Service detail | — |
| GET | `/users` | Active directory, admins also see emails and inactive users | — |
| GET | `/users/{{userId}}` | Admin only | — |
| GET | `/activity` | Latest 150 events, non-admins see incident events | — |
| GET | `/notifications` | Own notices only | — |
| GET | `/search?q=gateway` | Incidents and services, plus team for admins | — |
| POST | `/incidents` | Admin or Engineer | `{"title": "Gateway timeout", "description": "Repeated 503 responses", "category": "Application", "severity": "High", "service": "{{serviceId}}", "tags": ["api"]}` |
| PATCH | `/incidents/{{incidentId}}` | Admin, assigned engineer or unassigned reporter | `{"rootCause": "Bad configuration", "resolution": "Rolled back"}` |
| PATCH | `/incidents/{{incidentId}}/status` | Same edit permissions. Resolution needs owner or admin and summary | `{"status": "Acknowledged"}` |
| PATCH | `/incidents/{{incidentId}}/assign` | Admin or engineer claiming an unassigned incident. Admin can pass null | `{"assignee": "{{userId}}"}` |
| POST | `/incidents/{{incidentId}}/comments` | Engineer or Admin | `{"text": "Investigating"}` |
| DELETE | `/incidents/{{incidentId}}` | Admin, soft delete | — |
| POST | `/services` | Admin | `{"name": "Catalog", "category": "API", "environment": "Test", "owner": "{{userId}}", "description": "Catalog service", "status": "Operational"}` |
| PATCH | `/services/{{serviceId}}` | Admin | `{"status": "Degraded"}` |
| DELETE | `/services/{{serviceId}}` | Admin, archive with no active incidents | — |
| PATCH | `/users/{{userId}}/role` | Admin, other user only | `{"role": "Engineer"}` |
| PATCH | `/users/{{userId}}/status` | Admin, other user only | `{"active": true}` |
| GET | `/analytics/overview?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/trends?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/severity?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/status?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/services?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/workload?days=30` | Signed-in users, selected creation period | — |
| GET | `/analytics/export?days=30` | Signed-in users, CSV | — |
| PATCH | `/notifications/read-all` | Own notices only | — |
| PATCH | `/notifications/{{noteId}}/read` | Own notices only | — |

## Filters and conventions

Use MongoDB ObjectIds for path placeholders. The INC code is for search and display. Incident list accepts q, category, severity, status, service, assignee, page, limit (1–100) and sort (createdAt, -createdAt, -updatedAt, title). Example `GET /incidents?severity=High&page=1&limit=12`. List and analytics support days or a pair of from and to ISO dates. Use YYYY-MM-DD for both dates. List data is an object containing items, total, page and limit. See [database design](DATABASE-DESIGN.md) for metric definitions and [architecture](ARCHITECTURE.md) for transition order.