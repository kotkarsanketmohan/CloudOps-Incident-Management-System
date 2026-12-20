# CloudOps interview guide

Use these as explanations to verify against the code. Describe personal contributions accurately. A good demonstration starts with an incident, follows one request into MongoDB and ends with an independently verified outcome.

## Product and architecture

1. **What problem does CloudOps solve?** It keeps severity, ownership, investigation notes and resolution history together so a shift handoff does not depend on chat messages.
2. **What is the shortest demo?** Sign in as Admin, open a service, create a High incident, assign an engineer, advance the status and refresh to show persistence.
3. **Why MERN?** The assessment specifies MERN. React renders stateful screens, Express handles HTTP, Node executes JavaScript and MongoDB stores records.
4. **How would you describe the architecture?** It is a modular monolith with one API, one React client and a shared MongoDB database.
5. **Where does a request start?** The incident editor gathers values, normalizes tags and calls the Axios helper. Express validates the session and request before Mongoose writes.
6. **What separates server setup from tests?** app.js exports Express without binding a port. server.js connects to the configured database and starts listening.
7. **Why separate files by domain?** auth.js owns access, incidents.js handles incident operations and operations.js covers inventory and reporting. Shared schemas live in models.js.
8. **What would you extract first?** Transition rules could become a pure function tested with a matrix of current state, next state and actor.

## React

9. **What is local state used for?** useState tracks UI details such as an open modal or a selected reporting period.
10. **Why use context?** The current account is needed in multiple views. Context avoids passing it through every parent.
11. **What does React Query do?** It caches results by URL and handles loading, refetching and invalidation after successful writes.
12. **Why avoid clearing every query at login?** Removing the active session query can disconnect its observer. The implementation preserves that key and replaces its data.
13. **How are private pages protected?** Protected redirects missing sessions to login. Express independently checks each protected API request.
14. **How is form input checked?** React Hook Form uses Zod for authentication. Incident forms use native constraints plus strict API schemas.
15. **Why keep filters in the URL?** A filtered view survives a reload and can be shared with a teammate who has access.
16. **How does global search work?** A 250 ms timer delays the request until typing pauses. Arrow keys move the highlighted result and Enter opens it.
17. **How is the dashboard animated?** Framer Motion staggers cards and animates counters. MotionConfig and CSS honor reduced-motion preferences.
18. **How does the board recover from failure?** It waits for a confirmed server update. When a drag ends, the temporary transform disappears. A rejected write leaves the original data intact.
19. **What is the alternative to dragging?** Open a card and use the next-stage button. That path also accepts a resolution summary.
20. **How did bundle size change?** Loading Dashboard lazily and grouping chart dependencies keeps chart code out of the initial landing page path.

## Authentication and authorization

21. **How is a password stored?** bcryptjs hashes it with a work factor of 12. The hash is excluded from ordinary user queries.
22. **What does a JWT contain?** The subject is a user ID and v is the session version. The token expires after eight hours. Its contents should be treated as readable.
23. **Where is the token stored?** A SameSite Strict HTTP-only cookie travels with Axios requests. Production adds Secure and requires HTTPS configuration.
24. **How are sessions revoked?** Incrementing the stored version invalidates prior tokens for that user, including other devices.
25. **Why query the user on each request?** It enforces active status, current role and revocation. The trade-off is one database lookup.
26. **How are cross-site writes restricted?** A custom header forces browser preflight for cross-origin writes. The server checks the origin and limits credentialed CORS to one configured client.
27. **Can someone register as an admin?** No. The strict registration schema rejects extra role fields and assigns Viewer.
28. **What distinguishes 401 from 403?** Missing or invalid authentication returns 401. A known user without permission receives 403.
29. **Can two administrators deactivate each other?** This single-process server queues access changes and rechecks the actor. A distributed deployment would need a database-level invariant.
30. **How do you protect audit data?** Handlers log selected fields and actor IDs. No ordinary edit route is exposed for events. This does not make the database tamper-proof.

## Database and API

31. **Why use references?** Users and services are shared among incidents. Comments and history can grow independently from incident documents.
32. **How are incident codes generated?** MongoDB atomically increments one counter and the code has a unique index. Sequence gaps are acceptable.
33. **Why use optimistic concurrency?** Two users can edit a document at once. A version mismatch during save produces a conflict so one stale edit cannot silently overwrite another.
34. **What does populate do?** Mongoose resolves references into selected properties such as service and engineer names.
35. **How is pagination implemented?** A bounded limit and skip fetch the selected page with a deterministic ID tie-breaker. Cursor pagination would scale better for deep pages.
36. **Where is aggregation used?** The service listing matches active incidents and groups them by service ID. Dashboard metrics currently group lean query results in Node.
37. **Which indexes help?** Status and date support filtered work queues. Recipient and date support notification history. Each index adds storage and write cost.
38. **What does soft deletion preserve?** The historical incident, linked comments and audit trail stay in the database. Active reads exclude it.
39. **How is MTTR calculated?** Sum elapsed hours from creation to resolution and divide by completed incidents. Two and six hours average four hours. Unresolved items are excluded.
40. **What is the difference between severity and status?** Severity describes impact. Status describes progress. A Critical incident can already be Closed.
41. **Why validate transitions on the server?** A client can send a direct HTTP request. Only the next stage is accepted and resolution requires a summary.
42. **How are errors handled?** Express 5 forwards rejected asynchronous handlers to error middleware, which maps validation, duplication and stale writes to HTTP responses.
43. **How do notifications stay private?** Reads and update filters include the authenticated recipient ID. The UI polls for changes every 30 seconds.
44. **What is a key consistency limitation?** The incident, activity and notice writes are separate. A transaction or outbox would improve failure recovery.

## Delivery and verification

45. **How are API tests isolated?** Supertest drives the Express app against a temporary mongod started by mongodb-memory-server. The test process disconnects and stops it.
46. **What frontend behavior is tested?** Validation, permission-based controls, required editor fields, loading and errors, and private-route redirection.
47. **How does Docker Compose help?** It defines a local MongoDB volume, an API container and an Nginx web container with readiness checks.
48. **What does CI check?** The workflow installs locked dependencies, lints the sources, runs both suites and builds the client.
49. **How would you improve scale?** Move analytics into indexed database pipelines, group by immutable IDs, stream CSV and centralize access coordination.
50. **What did Code0 contribute?** Answer this only after using the extension. Show a real prompt, suggestion, accepted or rejected diff and independent test result from the development log.
