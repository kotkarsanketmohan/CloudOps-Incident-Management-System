# Collections and relationships

```mermaid
erDiagram
 USER ||--o{ SERVICE : owns
 USER ||--o{ INCIDENT : reports
 USER o|--o{ INCIDENT : assigned
 SERVICE ||--o{ INCIDENT : affects
 INCIDENT ||--o{ COMMENT : contains
 USER ||--o{ COMMENT : writes
 USER ||--o{ ACTIVITY : performs
 USER ||--o{ NOTIFICATION : receives
 INCIDENT o|--o{ NOTIFICATION : concerns
 COUNTER {
   string id
   int n
 }
 INCIDENT {
   string code
   string severity
   string status
   date resolvedAt
   boolean deleted
 }
 USER {
   string email
   string role
   boolean active
   int version
 }
```

Activity targets use resource type and ObjectId so an event can identify an incident, user or service. The counter is a separate record keyed by incident. Atomic increment generates display IDs. Database IDs are used for routes. Gaps are allowed if a write fails after allocation.

Users are deactivated. Archived services keep historical references. Incidents are soft-deleted and related notices removed. Comments stay attached to historical records. There is no restore UI. Unique indexes protect email, service name and incident code. Compound indexes support status/date, assignee/date and notification lookups. Real workloads should be checked with explain before adding more indexes.

## Analytics

The time filter applies to creation time. Custom dates use inclusive UTC calendar days. The rate is 100 times resolved or closed records divided by all non-deleted records in the selected cohort, rounded to a whole percent. A zero denominator displays 0%. MTTR averages elapsed hours from creation to first resolution among completed records only. No completed records displays a dash. Active means unresolved, including acknowledged and investigating. Critical active excludes resolved incidents. Workload counts use assignee names. Daily trend points include only dates with records. Service counts and current service health are workspace-wide snapshots.
