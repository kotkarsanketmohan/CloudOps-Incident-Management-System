# Application architecture

The browser renders React routes. TanStack Query owns server state. The authenticated user is shared through context. Express mounts a versioned router, and Mongoose validates writes. This small application groups controllers by feature. Shared rules and analytics are plain functions. The API has no dependency on a monitoring provider.

```mermaid
flowchart TD
 Browser[React and Vite] --> Cache[TanStack Query]
 Cache --> Client[Axios with cookies]
 Client --> Edge[Express security middleware]
 Edge --> Auth[Session and role checks]
 Auth --> Features[Incident and operations handlers]
 Features --> ODM[Mongoose]
 ODM --> DB[(MongoDB)]
```

## Request lifecycle

```mermaid
sequenceDiagram
 participant U as Engineer
 participant F as React
 participant A as Express
 participant D as MongoDB
 U->>F: Advance incident
 F->>A: PATCH status with cookie and header
 A->>D: Read active account and incident
 D-->>A: Role, assignment and version
 alt Allowed next stage
 A->>D: Save incident, log and notifications
 A-->>F: 200 with saved incident
 F->>A: Refetch affected queries
 else Invalid or forbidden
 A-->>F: 400 or 403
 F-->>U: Display error and keep original card
 end
```

## Session lifecycle

```mermaid
flowchart TD
 Login[Sign in] --> Compare{Active and password matches?}
 Compare -->|No| Deny[Return 401]
 Compare -->|Yes| Issue[Sign eight-hour JWT]
 Issue --> Cookie[HTTP-only SameSite Strict cookie]
 Cookie --> Verify{Valid JWT and account version?}
 Verify -->|No| Deny
 Verify -->|Yes| Access{Permitted action?}
 Access -->|No| Forbidden[Return 403]
 Access -->|Yes| Execute[Run handler]
 Execute -->|Logout| Revoke[Increment version and clear cookie]
```

Roles come from the current database record. Sessions expire after eight hours. Logout, password changes and access changes invalidate prior tokens for the account. State-changing calls require a custom header and check the browser origin. Keep frontend and API on the same site. Use HTTPS in production.

## Incident lifecycle

```mermaid
flowchart TD
 Open --> Acknowledged
 Acknowledged --> Investigating
 Investigating --> Progress[In Progress]
 Progress -->|Resolution recorded| Resolved
 Resolved --> Closed
```

An engineer can create and initially assign a report, claim an unassigned report and edit an assigned report. The original reporter can edit an unassigned report. Resolution requires ownership or an administrator. Administrators can reassign and soft-delete. Viewers read records and manage only their own account and notifications.
